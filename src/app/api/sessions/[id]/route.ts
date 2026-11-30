import { NextRequest, NextResponse } from "next/server";
import { ensureSchema, getSql, isMissingTableError } from "@/db";
import type { TransferSession } from "@/lib/types";

export const preferredRegion = "iad1";

async function upsertSessionAtomic(payload: TransferSession, updatedAt: Date) {
  const sql = getSql();
  if (!sql) return;

  const createdAt = payload.createdAt ? new Date(payload.createdAt) : updatedAt;

  // Batch everything into ONE single atomic HTTP round-trip to Neon
  const queries = [
    sql`
      INSERT INTO transfer_sessions (id, type, title, reference, created_at, updated_at)
      VALUES (
        ${payload.id},
        ${payload.type},
        ${payload.title},
        ${payload.reference ?? ""},
        ${createdAt.toISOString()},
        ${updatedAt.toISOString()}
      )
      ON CONFLICT (id) DO UPDATE SET
        type = EXCLUDED.type,
        title = EXCLUDED.title,
        reference = EXCLUDED.reference,
        updated_at = EXCLUDED.updated_at
    `,
    sql`DELETE FROM product_items WHERE session_id = ${payload.id}`,
  ];

  if (payload.items.length > 0) {
    const itemRows = payload.items.map((item) => ({
      id: item.id,
      session_id: payload.id,
      name: item.name,
      sku: item.sku ?? "",
      unit: item.unit || "pcs",
      base_quantity: item.baseQuantity,
      created_at: (item.createdAt ? new Date(item.createdAt) : updatedAt).toISOString(),
      updated_at: (item.updatedAt ? new Date(item.updatedAt) : updatedAt).toISOString(),
    }));

    queries.push(sql`
      INSERT INTO product_items (id, session_id, name, sku, unit, base_quantity, created_at, updated_at)
      SELECT id, session_id, name, sku, unit, base_quantity, created_at, updated_at
      FROM jsonb_to_recordset(${JSON.stringify(itemRows)}::jsonb) AS x(
        id text,
        session_id text,
        name text,
        sku text,
        unit text,
        base_quantity integer,
        created_at timestamptz,
        updated_at timestamptz
      )
    `);

    const subRows = payload.items.flatMap((item) =>
      item.subItems.map((sub) => ({
        id: sub.id,
        item_id: item.id,
        note: sub.note,
        quantity: sub.quantity,
        created_at: (sub.createdAt ? new Date(sub.createdAt) : updatedAt).toISOString(),
      }))
    );

    if (subRows.length > 0) {
      queries.push(sql`
        INSERT INTO sub_items (id, item_id, note, quantity, created_at)
        SELECT id, item_id, note, quantity, created_at
        FROM jsonb_to_recordset(${JSON.stringify(subRows)}::jsonb) AS x(
          id text,
          item_id text,
          note text,
          quantity integer,
          created_at timestamptz
        )
      `);
    }
  }

  await sql.transaction(queries);
}

export async function PUT(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  if (!getSql()) {
    return NextResponse.json({ mode: "local", saved: false });
  }

  try {
    const { id } = await context.params;
    const payload = (await request.json()) as TransferSession;

    if (!payload || payload.id !== id) {
      return NextResponse.json({ error: "Invalid session payload" }, { status: 400 });
    }

    const updatedAt = payload.updatedAt ? new Date(payload.updatedAt) : new Date();

    try {
      await upsertSessionAtomic(payload, updatedAt);
    } catch (error) {
      if (isMissingTableError(error)) {
        await ensureSchema();
        await upsertSessionAtomic(payload, updatedAt);
      } else {
        throw error;
      }
    }

    return NextResponse.json({
      mode: "neon",
      saved: true,
      updatedAt: updatedAt.toISOString(),
    });
  } catch (error) {
    console.error("Failed to save session to Neon:", error);
    return NextResponse.json({ error: "Failed to save session" }, { status: 500 });
  }
}

export async function DELETE(
  _request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const sql = getSql();
  if (!sql) {
    return NextResponse.json({ mode: "local", deleted: false });
  }

  try {
    const { id } = await context.params;
    try {
      await sql`DELETE FROM transfer_sessions WHERE id = ${id}`;
    } catch (error) {
      if (isMissingTableError(error)) {
        await ensureSchema();
        await sql`DELETE FROM transfer_sessions WHERE id = ${id}`;
      } else {
        throw error;
      }
    }
    return NextResponse.json({ mode: "neon", deleted: true });
  } catch (error) {
    console.error("Failed to delete session:", error);
    return NextResponse.json({ error: "Failed to delete session" }, { status: 500 });
  }
}

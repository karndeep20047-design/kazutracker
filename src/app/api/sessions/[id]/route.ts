import { NextRequest, NextResponse } from "next/server";
import { ensureSchema, getSql, isMissingTableError } from "@/db";
import type { ProductItem, SubItem, TransferSession, TransferType } from "@/lib/types";

export const preferredRegion = "iad1";

export type SessionPatchOp =
  | {
      op: "create_session";
      session: Pick<TransferSession, "id" | "type" | "title" | "reference" | "createdAt" | "updatedAt">;
    }
  | {
      op: "update_session";
      patch: Partial<Pick<TransferSession, "type" | "title" | "reference">>;
      updatedAt: string;
    }
  | {
      op: "add_item";
      item: Pick<ProductItem, "id" | "sessionId" | "name" | "sku" | "unit" | "baseQuantity" | "createdAt" | "updatedAt">;
    }
  | {
      op: "set_qty";
      itemId: string;
      baseQuantity: number;
      updatedAt: string;
    }
  | {
      op: "update_item";
      itemId: string;
      patch: Partial<Pick<ProductItem, "name" | "unit" | "sku">>;
      updatedAt: string;
    }
  | {
      op: "delete_item";
      itemId: string;
      updatedAt: string;
    }
  | {
      op: "add_sub";
      sub: SubItem;
      updatedAt: string;
    }
  | {
      op: "update_sub";
      itemId: string;
      subId: string;
      patch: Partial<Pick<SubItem, "note" | "quantity">>;
      updatedAt: string;
    }
  | {
      op: "delete_sub";
      itemId: string;
      subId: string;
      updatedAt: string;
    };

async function applyPatchOp(sessionId: string, body: SessionPatchOp) {
  const sql = getSql();
  if (!sql) return;

  switch (body.op) {
    case "create_session": {
      const s = body.session;
      await sql`
        INSERT INTO transfer_sessions (id, type, title, reference, created_at, updated_at)
        VALUES (${s.id}, ${s.type}, ${s.title}, ${s.reference ?? ""}, ${s.createdAt}, ${s.updatedAt})
        ON CONFLICT (id) DO UPDATE SET
          type = EXCLUDED.type,
          title = EXCLUDED.title,
          reference = EXCLUDED.reference,
          updated_at = EXCLUDED.updated_at
      `;
      return;
    }

    case "update_session": {
      const type = body.patch.type as TransferType | undefined;
      await sql`
        UPDATE transfer_sessions
        SET
          type = COALESCE(${type ?? null}, type),
          title = COALESCE(${body.patch.title ?? null}, title),
          reference = COALESCE(${body.patch.reference ?? null}, reference),
          updated_at = ${body.updatedAt}
        WHERE id = ${sessionId}
      `;
      return;
    }

    case "add_item": {
      const i = body.item;
      await sql`
        WITH ins AS (
          INSERT INTO product_items (id, session_id, name, sku, unit, base_quantity, created_at, updated_at)
          VALUES (${i.id}, ${sessionId}, ${i.name}, ${i.sku ?? ""}, ${i.unit}, ${i.baseQuantity}, ${i.createdAt}, ${i.updatedAt})
          ON CONFLICT (id) DO UPDATE SET
            name = EXCLUDED.name,
            sku = EXCLUDED.sku,
            unit = EXCLUDED.unit,
            base_quantity = EXCLUDED.base_quantity,
            updated_at = EXCLUDED.updated_at
        )
        UPDATE transfer_sessions SET updated_at = ${i.updatedAt} WHERE id = ${sessionId}
      `;
      return;
    }

    case "set_qty": {
      await sql`
        WITH upd AS (
          UPDATE product_items
          SET base_quantity = ${body.baseQuantity}, updated_at = ${body.updatedAt}
          WHERE id = ${body.itemId} AND session_id = ${sessionId}
        )
        UPDATE transfer_sessions SET updated_at = ${body.updatedAt} WHERE id = ${sessionId}
      `;
      return;
    }

    case "update_item": {
      await sql`
        WITH upd AS (
          UPDATE product_items
          SET
            name = COALESCE(${body.patch.name ?? null}, name),
            unit = COALESCE(${body.patch.unit ?? null}, unit),
            sku = COALESCE(${body.patch.sku ?? null}, sku),
            updated_at = ${body.updatedAt}
          WHERE id = ${body.itemId} AND session_id = ${sessionId}
        )
        UPDATE transfer_sessions SET updated_at = ${body.updatedAt} WHERE id = ${sessionId}
      `;
      return;
    }

    case "delete_item": {
      await sql`
        WITH del AS (
          DELETE FROM product_items WHERE id = ${body.itemId} AND session_id = ${sessionId}
        )
        UPDATE transfer_sessions SET updated_at = ${body.updatedAt} WHERE id = ${sessionId}
      `;
      return;
    }

    case "add_sub": {
      const s = body.sub;
      await sql`
        WITH ins AS (
          INSERT INTO sub_items (id, item_id, note, quantity, created_at)
          VALUES (${s.id}, ${s.itemId}, ${s.note}, ${s.quantity}, ${s.createdAt})
          ON CONFLICT (id) DO UPDATE SET note = EXCLUDED.note, quantity = EXCLUDED.quantity
        ),
        touch_item AS (
          UPDATE product_items SET updated_at = ${body.updatedAt} WHERE id = ${s.itemId}
        )
        UPDATE transfer_sessions SET updated_at = ${body.updatedAt} WHERE id = ${sessionId}
      `;
      return;
    }

    case "update_sub": {
      await sql`
        WITH upd AS (
          UPDATE sub_items
          SET
            note = COALESCE(${body.patch.note ?? null}, note),
            quantity = COALESCE(${body.patch.quantity ?? null}, quantity)
          WHERE id = ${body.subId} AND item_id = ${body.itemId}
        ),
        touch_item AS (
          UPDATE product_items SET updated_at = ${body.updatedAt} WHERE id = ${body.itemId}
        )
        UPDATE transfer_sessions SET updated_at = ${body.updatedAt} WHERE id = ${sessionId}
      `;
      return;
    }

    case "delete_sub": {
      await sql`
        WITH del AS (
          DELETE FROM sub_items WHERE id = ${body.subId} AND item_id = ${body.itemId}
        ),
        touch_item AS (
          UPDATE product_items SET updated_at = ${body.updatedAt} WHERE id = ${body.itemId}
        )
        UPDATE transfer_sessions SET updated_at = ${body.updatedAt} WHERE id = ${sessionId}
      `;
      return;
    }
  }
}

/**
 * Ultra-fast single-statement micro-mutation endpoint (no table wipe/rebuild).
 */
export async function PATCH(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  if (!getSql()) {
    return NextResponse.json({ mode: "local", saved: false });
  }

  try {
    const { id } = await context.params;
    const body = (await request.json()) as SessionPatchOp;
    if (!body || !body.op) {
      return NextResponse.json({ error: "Invalid patch payload" }, { status: 400 });
    }

    try {
      await applyPatchOp(id, body);
    } catch (error) {
      if (isMissingTableError(error)) {
        await ensureSchema();
        await applyPatchOp(id, body);
      } else {
        throw error;
      }
    }

    return NextResponse.json({ mode: "neon", saved: true });
  } catch (error) {
    console.error("Failed to patch session in Neon:", error);
    return NextResponse.json({ error: "Failed to save change" }, { status: 500 });
  }
}

async function upsertSessionAtomic(payload: TransferSession, updatedAt: Date) {
  const sql = getSql();
  if (!sql) return;

  const createdAt = payload.createdAt ? new Date(payload.createdAt) : updatedAt;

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

/**
 * Full session atomic upsert (used for Undo, JSON Restore, or initial cloud seed).
 */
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

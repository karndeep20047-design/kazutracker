import { NextRequest, NextResponse } from "next/server";
import { eq } from "drizzle-orm";
import { getDb, ensureSchema } from "@/db";
import { transferSessions, productItems, subItems } from "@/db/schema";
import type { TransferSession } from "@/lib/types";

export async function PUT(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const db = getDb();
  if (!db) {
    return NextResponse.json({ mode: "local", saved: false });
  }

  try {
    await ensureSchema();
    const { id } = await context.params;
    const payload = (await request.json()) as TransferSession;

    if (!payload || payload.id !== id) {
      return NextResponse.json({ error: "Invalid session payload" }, { status: 400 });
    }

    const now = new Date();
    const createdAt = payload.createdAt ? new Date(payload.createdAt) : now;
    const updatedAt = payload.updatedAt ? new Date(payload.updatedAt) : now;

    await db
      .insert(transferSessions)
      .values({
        id: payload.id,
        type: payload.type,
        title: payload.title,
        reference: payload.reference ?? "",
        createdAt,
        updatedAt,
      })
      .onConflictDoUpdate({
        target: transferSessions.id,
        set: {
          type: payload.type,
          title: payload.title,
          reference: payload.reference ?? "",
          updatedAt,
        },
      });

    // Replace child items & sub-items cleanly to guarantee exact sync
    await db.delete(productItems).where(eq(productItems.sessionId, payload.id));

    if (payload.items.length > 0) {
      await db.insert(productItems).values(
        payload.items.map((item) => ({
          id: item.id,
          sessionId: payload.id,
          name: item.name,
          sku: item.sku ?? "",
          unit: item.unit || "pcs",
          baseQuantity: item.baseQuantity,
          createdAt: item.createdAt ? new Date(item.createdAt) : now,
          updatedAt: item.updatedAt ? new Date(item.updatedAt) : now,
        }))
      );

      const allSubs = payload.items.flatMap((item) =>
        item.subItems.map((sub) => ({
          id: sub.id,
          itemId: item.id,
          note: sub.note,
          quantity: sub.quantity,
          createdAt: sub.createdAt ? new Date(sub.createdAt) : now,
        }))
      );

      if (allSubs.length > 0) {
        await db.insert(subItems).values(allSubs);
      }
    }

    return NextResponse.json({ mode: "neon", saved: true, updatedAt: updatedAt.toISOString() });
  } catch (error) {
    console.error("Failed to save session to Neon:", error);
    return NextResponse.json({ error: "Failed to save session" }, { status: 500 });
  }
}

export async function DELETE(
  _request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const db = getDb();
  if (!db) {
    return NextResponse.json({ mode: "local", deleted: false });
  }

  try {
    await ensureSchema();
    const { id } = await context.params;
    await db.delete(transferSessions).where(eq(transferSessions.id, id));
    return NextResponse.json({ mode: "neon", deleted: true });
  } catch (error) {
    console.error("Failed to delete session:", error);
    return NextResponse.json({ error: "Failed to delete session" }, { status: 500 });
  }
}

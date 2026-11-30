import { NextResponse } from "next/server";
import { desc } from "drizzle-orm";
import { getDb, ensureSchema } from "@/db";
import { transferSessions, productItems, subItems } from "@/db/schema";
import type { TransferSession, TransferType } from "@/lib/types";

export async function GET() {
  const db = getDb();
  if (!db) {
    return NextResponse.json({ mode: "local", sessions: null });
  }

  try {
    await ensureSchema();
    const [sessionsRows, itemsRows, subsRows] = await Promise.all([
      db.select().from(transferSessions).orderBy(desc(transferSessions.createdAt)),
      db.select().from(productItems).orderBy(productItems.createdAt),
      db.select().from(subItems).orderBy(subItems.createdAt),
    ]);

    const subsByItem = new Map<string, TransferSession["items"][number]["subItems"]>();
    for (const sub of subsRows) {
      const list = subsByItem.get(sub.itemId) ?? [];
      list.push({
        id: sub.id,
        itemId: sub.itemId,
        note: sub.note,
        quantity: sub.quantity,
        createdAt: sub.createdAt.toISOString(),
      });
      subsByItem.set(sub.itemId, list);
    }

    const itemsBySession = new Map<string, TransferSession["items"]>();
    for (const item of itemsRows) {
      const list = itemsBySession.get(item.sessionId) ?? [];
      list.push({
        id: item.id,
        sessionId: item.sessionId,
        name: item.name,
        sku: item.sku ?? "",
        unit: item.unit,
        baseQuantity: item.baseQuantity,
        subItems: subsByItem.get(item.id) ?? [],
        createdAt: item.createdAt.toISOString(),
        updatedAt: item.updatedAt.toISOString(),
      });
      itemsBySession.set(item.sessionId, list);
    }

    const hydrated: TransferSession[] = sessionsRows.map((s) => ({
      id: s.id,
      type: (s.type as TransferType) || "stock_in",
      title: s.title,
      reference: s.reference ?? "",
      createdAt: s.createdAt.toISOString(),
      updatedAt: s.updatedAt.toISOString(),
      items: itemsBySession.get(s.id) ?? [],
    }));

    return NextResponse.json({ mode: "neon", sessions: hydrated });
  } catch (error) {
    console.error("Failed to load sessions from Neon:", error);
    return NextResponse.json(
      { mode: "local", sessions: null, error: "Database query failed" },
      { status: 500 }
    );
  }
}

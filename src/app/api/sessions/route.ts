import { NextResponse } from "next/server";
import { ensureSchema, getSql, isMissingTableError } from "@/db";
import type { TransferSession } from "@/lib/types";

export const preferredRegion = "iad1";

async function queryAllSessions(): Promise<TransferSession[]> {
  const sql = getSql();
  if (!sql) return [];

  const rows = await sql`
    WITH subs_by_item AS (
      SELECT
        item_id,
        jsonb_agg(
          jsonb_build_object(
            'id', id,
            'itemId', item_id,
            'note', note,
            'quantity', quantity,
            'createdAt', to_char(created_at AT TIME ZONE 'UTC', 'YYYY-MM-DD"T"HH24:MI:SS.MS"Z"')
          )
          ORDER BY created_at ASC
        ) AS sub_items
      FROM sub_items
      GROUP BY item_id
    ),
    items_by_session AS (
      SELECT
        p.session_id,
        jsonb_agg(
          jsonb_build_object(
            'id', p.id,
            'sessionId', p.session_id,
            'name', p.name,
            'sku', COALESCE(p.sku, ''),
            'unit', p.unit,
            'baseQuantity', p.base_quantity,
            'subItems', COALESCE(s.sub_items, '[]'::jsonb),
            'createdAt', to_char(p.created_at AT TIME ZONE 'UTC', 'YYYY-MM-DD"T"HH24:MI:SS.MS"Z"'),
            'updatedAt', to_char(p.updated_at AT TIME ZONE 'UTC', 'YYYY-MM-DD"T"HH24:MI:SS.MS"Z"')
          )
          ORDER BY p.created_at ASC
        ) AS items
      FROM product_items p
      LEFT JOIN subs_by_item s ON s.item_id = p.id
      GROUP BY p.session_id
    )
    SELECT COALESCE(
      jsonb_agg(
        jsonb_build_object(
          'id', ts.id,
          'type', ts.type,
          'title', ts.title,
          'reference', COALESCE(ts.reference, ''),
          'createdAt', to_char(ts.created_at AT TIME ZONE 'UTC', 'YYYY-MM-DD"T"HH24:MI:SS.MS"Z"'),
          'updatedAt', to_char(ts.updated_at AT TIME ZONE 'UTC', 'YYYY-MM-DD"T"HH24:MI:SS.MS"Z"'),
          'items', COALESCE(i.items, '[]'::jsonb)
        )
        ORDER BY ts.created_at DESC
      ),
      '[]'::jsonb
    ) AS sessions
    FROM transfer_sessions ts
    LEFT JOIN items_by_session i ON i.session_id = ts.id
  `;

  return ((rows[0] as { sessions?: TransferSession[] })?.sessions ?? []);
}

export async function GET() {
  if (!getSql()) {
    return NextResponse.json({ mode: "local", sessions: null });
  }

  try {
    let sessions: TransferSession[];
    try {
      sessions = await queryAllSessions();
    } catch (error) {
      if (isMissingTableError(error)) {
        await ensureSchema();
        sessions = await queryAllSessions();
      } else {
        throw error;
      }
    }

    return NextResponse.json({ mode: "neon", sessions });
  } catch (error) {
    console.error("Failed to load sessions from Neon:", error);
    return NextResponse.json(
      { mode: "local", sessions: null, error: "Database query failed" },
      { status: 500 }
    );
  }
}

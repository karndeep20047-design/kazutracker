import { NextResponse } from "next/server";
import { ensureSchema, getSql, isMissingTableError } from "@/db";
import { DEFAULT_PROFILE, type TransferSession, type UserProfile } from "@/lib/types";

export const preferredRegion = "iad1";

async function fetchBootstrapPayload() {
  const sql = getSql();
  if (!sql) return null;

  // Single SQL round-trip: fetches all sessions + nested products + nested sub-notes + profile at once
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
    ),
    all_sessions AS (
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
    ),
    current_profile AS (
      SELECT jsonb_build_object(
        'id', id,
        'fullName', full_name,
        'role', role,
        'companyName', company_name,
        'warehouseLocation', warehouse_location,
        'email', email,
        'avatarColor', avatar_color,
        'defaultUnit', default_unit,
        'defaultTransferType', default_transfer_type,
        'theme', theme,
        'updatedAt', to_char(updated_at AT TIME ZONE 'UTC', 'YYYY-MM-DD"T"HH24:MI:SS.MS"Z"')
      ) AS profile
      FROM user_profiles
      WHERE id = ${DEFAULT_PROFILE.id}
      LIMIT 1
    )
    SELECT
      (SELECT sessions FROM all_sessions) AS sessions,
      (SELECT profile FROM current_profile) AS profile
  `;

  const row = rows[0] as {
    sessions: TransferSession[] | null;
    profile: UserProfile | null;
  };

  return {
    mode: "neon" as const,
    sessions: row?.sessions ?? [],
    profile: row?.profile ?? null,
  };
}

export async function GET() {
  if (!getSql()) {
    return NextResponse.json({ mode: "local", sessions: null, profile: null });
  }

  try {
    const payload = await fetchBootstrapPayload();
    return NextResponse.json(payload);
  } catch (error) {
    if (isMissingTableError(error)) {
      try {
        await ensureSchema();
        const payload = await fetchBootstrapPayload();
        return NextResponse.json(payload);
      } catch (retryError) {
        console.error("Bootstrap retry failed:", retryError);
      }
    } else {
      console.error("Bootstrap query failed:", error);
    }

    return NextResponse.json(
      { mode: "local", sessions: null, profile: null, error: "Database query failed" },
      { status: 500 }
    );
  }
}

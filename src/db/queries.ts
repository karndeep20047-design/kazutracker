import { ensureSchema, getSql, isMissingTableError } from "@/db";
import { DEFAULT_PROFILE, type TransferSession, type UserProfile } from "@/lib/types";

export interface BootstrapData {
  mode: "neon" | "local";
  sessions: TransferSession[] | null;
  profile: UserProfile | null;
}

async function queryBootstrap(): Promise<BootstrapData> {
  const sql = getSql();
  if (!sql) {
    return { mode: "local", sessions: null, profile: null };
  }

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
          ORDER BY p.created_at DESC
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
    mode: "neon",
    sessions: row?.sessions ?? [],
    profile: row?.profile ?? null,
  };
}

export async function fetchBootstrapData(): Promise<BootstrapData> {
  if (!getSql()) {
    return { mode: "local", sessions: null, profile: null };
  }

  try {
    return await queryBootstrap();
  } catch (error) {
    if (isMissingTableError(error)) {
      await ensureSchema();
      return await queryBootstrap();
    }
    throw error;
  }
}

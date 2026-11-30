import { NextRequest, NextResponse } from "next/server";
import { ensureSchema, getSql, isMissingTableError } from "@/db";
import { DEFAULT_PROFILE, type UserProfile, type TransferType } from "@/lib/types";

export const preferredRegion = "iad1";

export async function GET() {
  const sql = getSql();
  if (!sql) {
    return NextResponse.json({ mode: "local", profile: null });
  }

  try {
    const query = () => sql`
      SELECT id, full_name, role, company_name, warehouse_location, email, avatar_color,
             default_unit, default_transfer_type, theme, updated_at
      FROM user_profiles
      WHERE id = ${DEFAULT_PROFILE.id}
      LIMIT 1
    `;

    let rows;
    try {
      rows = await query();
    } catch (error) {
      if (isMissingTableError(error)) {
        await ensureSchema();
        rows = await query();
      } else {
        throw error;
      }
    }

    if (rows.length === 0) {
      return NextResponse.json({ mode: "neon", profile: null });
    }

    const row = rows[0] as Record<string, unknown>;
    const profile: UserProfile = {
      id: String(row.id),
      fullName: String(row.full_name),
      role: String(row.role),
      companyName: String(row.company_name),
      warehouseLocation: String(row.warehouse_location),
      email: String(row.email),
      avatarColor: String(row.avatar_color),
      defaultUnit: String(row.default_unit),
      defaultTransferType: (String(row.default_transfer_type) as TransferType) || "stock_in",
      theme: (String(row.theme) as UserProfile["theme"]) || "light",
      updatedAt: new Date(String(row.updated_at)).toISOString(),
    };

    return NextResponse.json({ mode: "neon", profile });
  } catch (error) {
    console.error("Failed to fetch profile:", error);
    return NextResponse.json({ mode: "local", profile: null }, { status: 500 });
  }
}

export async function PUT(request: NextRequest) {
  const sql = getSql();
  if (!sql) {
    return NextResponse.json({ mode: "local", saved: false });
  }

  try {
    const payload = (await request.json()) as UserProfile;
    const now = new Date();
    const id = payload.id || DEFAULT_PROFILE.id;

    const upsert = () => sql`
      INSERT INTO user_profiles (
        id, full_name, role, company_name, warehouse_location, email,
        avatar_color, default_unit, default_transfer_type, theme, updated_at
      )
      VALUES (
        ${id},
        ${payload.fullName},
        ${payload.role},
        ${payload.companyName},
        ${payload.warehouseLocation},
        ${payload.email},
        ${payload.avatarColor},
        ${payload.defaultUnit},
        ${payload.defaultTransferType},
        ${payload.theme},
        ${now.toISOString()}
      )
      ON CONFLICT (id) DO UPDATE SET
        full_name = EXCLUDED.full_name,
        role = EXCLUDED.role,
        company_name = EXCLUDED.company_name,
        warehouse_location = EXCLUDED.warehouse_location,
        email = EXCLUDED.email,
        avatar_color = EXCLUDED.avatar_color,
        default_unit = EXCLUDED.default_unit,
        default_transfer_type = EXCLUDED.default_transfer_type,
        theme = EXCLUDED.theme,
        updated_at = EXCLUDED.updated_at
    `;

    try {
      await upsert();
    } catch (error) {
      if (isMissingTableError(error)) {
        await ensureSchema();
        await upsert();
      } else {
        throw error;
      }
    }

    return NextResponse.json({ mode: "neon", saved: true, updatedAt: now.toISOString() });
  } catch (error) {
    console.error("Failed to save profile:", error);
    return NextResponse.json({ error: "Failed to save profile" }, { status: 500 });
  }
}

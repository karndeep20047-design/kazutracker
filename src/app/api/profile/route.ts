import { NextRequest, NextResponse } from "next/server";
import { eq } from "drizzle-orm";
import { getDb, ensureSchema } from "@/db";
import { userProfiles } from "@/db/schema";
import { DEFAULT_PROFILE, type UserProfile, type TransferType } from "@/lib/types";

export async function GET() {
  const db = getDb();
  if (!db) {
    return NextResponse.json({ mode: "local", profile: null });
  }

  try {
    await ensureSchema();
    const rows = await db
      .select()
      .from(userProfiles)
      .where(eq(userProfiles.id, DEFAULT_PROFILE.id))
      .limit(1);

    if (rows.length === 0) {
      return NextResponse.json({ mode: "neon", profile: null });
    }

    const row = rows[0];
    const profile: UserProfile = {
      id: row.id,
      fullName: row.fullName,
      role: row.role,
      companyName: row.companyName,
      warehouseLocation: row.warehouseLocation,
      email: row.email,
      avatarColor: row.avatarColor,
      defaultUnit: row.defaultUnit,
      defaultTransferType: (row.defaultTransferType as TransferType) || "stock_in",
      theme: (row.theme as UserProfile["theme"]) || "light",
      updatedAt: row.updatedAt.toISOString(),
    };

    return NextResponse.json({ mode: "neon", profile });
  } catch (error) {
    console.error("Failed to fetch profile:", error);
    return NextResponse.json({ mode: "local", profile: null }, { status: 500 });
  }
}

export async function PUT(request: NextRequest) {
  const db = getDb();
  if (!db) {
    return NextResponse.json({ mode: "local", saved: false });
  }

  try {
    await ensureSchema();
    const payload = (await request.json()) as UserProfile;
    const now = new Date();

    await db
      .insert(userProfiles)
      .values({
        id: payload.id || DEFAULT_PROFILE.id,
        fullName: payload.fullName,
        role: payload.role,
        companyName: payload.companyName,
        warehouseLocation: payload.warehouseLocation,
        email: payload.email,
        avatarColor: payload.avatarColor,
        defaultUnit: payload.defaultUnit,
        defaultTransferType: payload.defaultTransferType,
        theme: payload.theme,
        updatedAt: now,
      })
      .onConflictDoUpdate({
        target: userProfiles.id,
        set: {
          fullName: payload.fullName,
          role: payload.role,
          companyName: payload.companyName,
          warehouseLocation: payload.warehouseLocation,
          email: payload.email,
          avatarColor: payload.avatarColor,
          defaultUnit: payload.defaultUnit,
          defaultTransferType: payload.defaultTransferType,
          theme: payload.theme,
          updatedAt: now,
        },
      });

    return NextResponse.json({ mode: "neon", saved: true, updatedAt: now.toISOString() });
  } catch (error) {
    console.error("Failed to save profile:", error);
    return NextResponse.json({ error: "Failed to save profile" }, { status: 500 });
  }
}

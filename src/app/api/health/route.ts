import { NextRequest, NextResponse } from "next/server";
import { getSql, isDatabaseConfigured } from "@/db";

export const preferredRegion = "iad1";

export async function GET(request: NextRequest) {
  const configured = isDatabaseConfigured();
  const warm = request.nextUrl.searchParams.get("warm") === "1";

  if (configured && warm) {
    const sql = getSql();
    if (sql) {
      try {
        await sql`SELECT 1`;
      } catch {
        // Ignore warmup errors
      }
    }
  }

  return NextResponse.json({
    mode: configured ? "neon" : "local",
    configured,
    timestamp: new Date().toISOString(),
  });
}

import { NextResponse } from "next/server";
import { fetchBootstrapData } from "@/db/queries";

export const preferredRegion = "iad1";

export async function GET() {
  try {
    const payload = await fetchBootstrapData();
    return NextResponse.json(payload);
  } catch (error) {
    console.error("Bootstrap query failed:", error);
    return NextResponse.json(
      { mode: "local", sessions: null, profile: null, error: "Database query failed" },
      { status: 500 }
    );
  }
}

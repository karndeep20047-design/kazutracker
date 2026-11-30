import { NextResponse } from "next/server";
import { isDatabaseConfigured } from "@/db";

export async function GET() {
  const configured = isDatabaseConfigured();
  return NextResponse.json({
    mode: configured ? "neon" : "local",
    configured,
    timestamp: new Date().toISOString(),
  });
}

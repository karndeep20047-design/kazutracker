import { neon } from "@neondatabase/serverless";
import { drizzle } from "drizzle-orm/neon-http";
import * as schema from "./schema";

export function isDatabaseConfigured(): boolean {
  const url = process.env.DATABASE_URL;
  return Boolean(url && url.trim().length > 0 && url.startsWith("postgres"));
}

export function getDb() {
  const url = process.env.DATABASE_URL;
  if (!url || !url.startsWith("postgres")) {
    return null;
  }
  const sql = neon(url);
  return drizzle(sql, { schema });
}

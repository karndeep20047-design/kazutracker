import { neon } from "@neondatabase/serverless";
import { drizzle } from "drizzle-orm/neon-http";
import * as schema from "./schema";

let schemaInitPromise: Promise<void> | null = null;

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

/**
 * Ensures the PostgreSQL tables exist on first connection (safe & idempotent).
 * Cached per serverless instance so subsequent requests incur zero overhead.
 */
export async function ensureSchema(): Promise<void> {
  const url = process.env.DATABASE_URL;
  if (!url || !url.startsWith("postgres")) return;

  if (!schemaInitPromise) {
    const sql = neon(url);
    schemaInitPromise = (async () => {
      await sql`
        CREATE TABLE IF NOT EXISTS transfer_sessions (
          id text PRIMARY KEY,
          type text NOT NULL DEFAULT 'stock_in',
          title text NOT NULL,
          reference text DEFAULT '',
          created_at timestamptz NOT NULL DEFAULT now(),
          updated_at timestamptz NOT NULL DEFAULT now()
        )
      `;
      await sql`
        CREATE TABLE IF NOT EXISTS product_items (
          id text PRIMARY KEY,
          session_id text NOT NULL REFERENCES transfer_sessions(id) ON DELETE CASCADE,
          name text NOT NULL,
          sku text DEFAULT '',
          unit text NOT NULL DEFAULT 'pcs',
          base_quantity integer NOT NULL DEFAULT 0,
          created_at timestamptz NOT NULL DEFAULT now(),
          updated_at timestamptz NOT NULL DEFAULT now()
        )
      `;
      await sql`
        CREATE TABLE IF NOT EXISTS sub_items (
          id text PRIMARY KEY,
          item_id text NOT NULL REFERENCES product_items(id) ON DELETE CASCADE,
          note text NOT NULL,
          quantity integer NOT NULL DEFAULT 1,
          created_at timestamptz NOT NULL DEFAULT now()
        )
      `;
      await sql`
        CREATE TABLE IF NOT EXISTS user_profiles (
          id text PRIMARY KEY,
          full_name text NOT NULL DEFAULT 'Operations Lead',
          role text NOT NULL DEFAULT 'Inventory Manager',
          company_name text NOT NULL DEFAULT 'StockFlow Warehouse',
          warehouse_location text NOT NULL DEFAULT 'Main Distribution Hub',
          email text NOT NULL DEFAULT 'ops@stockflow.local',
          avatar_color text NOT NULL DEFAULT '#0A84FF',
          default_unit text NOT NULL DEFAULT 'pcs',
          default_transfer_type text NOT NULL DEFAULT 'stock_in',
          theme text NOT NULL DEFAULT 'light',
          updated_at timestamptz NOT NULL DEFAULT now()
        )
      `;
    })().catch((err) => {
      schemaInitPromise = null;
      throw err;
    });
  }

  return schemaInitPromise;
}

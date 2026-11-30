import { neon, type NeonQueryFunction } from "@neondatabase/serverless";
import { drizzle } from "drizzle-orm/neon-http";
import * as schema from "./schema";

let cachedSql: NeonQueryFunction<false, false> | null = null;
let cachedUrl: string | null = null;
let schemaInitPromise: Promise<void> | null = null;

export function isDatabaseConfigured(): boolean {
  const url = process.env.DATABASE_URL;
  return Boolean(url && url.trim().length > 0 && url.startsWith("postgres"));
}

export function getSql(): NeonQueryFunction<false, false> | null {
  const url = process.env.DATABASE_URL;
  if (!url || !url.startsWith("postgres")) {
    return null;
  }
  if (!cachedSql || cachedUrl !== url) {
    cachedSql = neon(url);
    cachedUrl = url;
  }
  return cachedSql;
}

export function getDb() {
  const sql = getSql();
  if (!sql) return null;
  return drizzle(sql, { schema });
}

export function isMissingTableError(error: unknown): boolean {
  if (!error || typeof error !== "object") return false;
  const err = error as { code?: string; cause?: { code?: string }; message?: string };
  return (
    err.code === "42P01" ||
    err.cause?.code === "42P01" ||
    Boolean(err.message && err.message.includes("does not exist"))
  );
}

/**
 * Only runs when a query hits a missing-table error (42P01) on a brand-new DB.
 * Uses a single batched transaction so cold starts on existing DBs pay 0ms overhead.
 */
export async function ensureSchema(): Promise<void> {
  const sql = getSql();
  if (!sql) return;

  if (!schemaInitPromise) {
    schemaInitPromise = sql
      .transaction([
        sql`
          CREATE TABLE IF NOT EXISTS transfer_sessions (
            id text PRIMARY KEY,
            type text NOT NULL DEFAULT 'stock_in',
            title text NOT NULL,
            reference text DEFAULT '',
            created_at timestamptz NOT NULL DEFAULT now(),
            updated_at timestamptz NOT NULL DEFAULT now()
          )
        `,
        sql`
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
        `,
        sql`
          CREATE TABLE IF NOT EXISTS sub_items (
            id text PRIMARY KEY,
            item_id text NOT NULL REFERENCES product_items(id) ON DELETE CASCADE,
            note text NOT NULL,
            quantity integer NOT NULL DEFAULT 1,
            created_at timestamptz NOT NULL DEFAULT now()
          )
        `,
        sql`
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
        `,
        sql`CREATE INDEX IF NOT EXISTS idx_transfer_sessions_created_at ON transfer_sessions(created_at DESC)`,
        sql`CREATE INDEX IF NOT EXISTS idx_product_items_session_id ON product_items(session_id)`,
        sql`CREATE INDEX IF NOT EXISTS idx_sub_items_item_id ON sub_items(item_id)`,
      ])
      .then(() => undefined)
      .catch((err) => {
        schemaInitPromise = null;
        throw err;
      });
  }

  return schemaInitPromise;
}

import { pgTable, text, integer, timestamp } from "drizzle-orm/pg-core";

export const transferSessions = pgTable("transfer_sessions", {
  id: text("id").primaryKey(),
  type: text("type").notNull().default("stock_in"),
  title: text("title").notNull(),
  reference: text("reference").default(""),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
});

export const productItems = pgTable("product_items", {
  id: text("id").primaryKey(),
  sessionId: text("session_id")
    .notNull()
    .references(() => transferSessions.id, { onDelete: "cascade" }),
  name: text("name").notNull(),
  sku: text("sku").default(""),
  unit: text("unit").notNull().default("pcs"),
  baseQuantity: integer("base_quantity").notNull().default(0),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
});

export const subItems = pgTable("sub_items", {
  id: text("id").primaryKey(),
  itemId: text("item_id")
    .notNull()
    .references(() => productItems.id, { onDelete: "cascade" }),
  note: text("note").notNull(),
  quantity: integer("quantity").notNull().default(1),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

export const userProfiles = pgTable("user_profiles", {
  id: text("id").primaryKey(),
  fullName: text("full_name").notNull().default("Operations Lead"),
  role: text("role").notNull().default("Inventory Manager"),
  companyName: text("company_name").notNull().default("StockFlow Warehouse"),
  warehouseLocation: text("warehouse_location").notNull().default("Main Distribution Hub"),
  email: text("email").notNull().default("ops@stockflow.local"),
  avatarColor: text("avatar_color").notNull().default("#0A84FF"),
  defaultUnit: text("default_unit").notNull().default("pcs"),
  defaultTransferType: text("default_transfer_type").notNull().default("stock_in"),
  theme: text("theme").notNull().default("light"),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
});

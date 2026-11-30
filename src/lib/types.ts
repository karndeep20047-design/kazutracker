export type TransferType = "stock_in" | "stock_out" | "transfer";

export interface SubItem {
  id: string;
  itemId: string;
  note: string;
  quantity: number;
  createdAt: string;
}

export interface ProductItem {
  id: string;
  sessionId: string;
  name: string;
  sku?: string;
  unit: string;
  baseQuantity: number;
  subItems: SubItem[];
  createdAt: string;
  updatedAt: string;
}

export interface TransferSession {
  id: string;
  type: TransferType;
  title: string;
  reference?: string;
  createdAt: string;
  updatedAt: string;
  items: ProductItem[];
}

export interface UserProfile {
  id: string;
  fullName: string;
  role: string;
  companyName: string;
  warehouseLocation: string;
  email: string;
  avatarColor: string;
  defaultUnit: string;
  defaultTransferType: TransferType;
  theme: "light" | "dark" | "system";
  updatedAt: string;
}

export type OverviewMode = "graph" | "sheet" | "list_vertical" | "list_horizontal";

export type AppScreen = "workspace" | "overview" | "settings";

export function getSubTotal(item: ProductItem): number {
  return item.subItems.reduce((sum, sub) => sum + sub.quantity, 0);
}

export function getItemTotal(item: ProductItem): number {
  return item.baseQuantity + getSubTotal(item);
}

export function getSessionTotalQuantity(session: TransferSession): number {
  return session.items.reduce((sum, item) => sum + getItemTotal(item), 0);
}

export function getSessionSubItemCount(session: TransferSession): number {
  return session.items.reduce((sum, item) => sum + item.subItems.length, 0);
}

export const DEFAULT_PROFILE: UserProfile = {
  id: "default-profile",
  fullName: "Operations Lead",
  role: "Inventory Manager",
  companyName: "StockFlow Warehouse",
  warehouseLocation: "Main Distribution Hub",
  email: "ops@stockflow.local",
  avatarColor: "#0A84FF",
  defaultUnit: "pcs",
  defaultTransferType: "stock_in",
  theme: "light",
  updatedAt: new Date().toISOString(),
};

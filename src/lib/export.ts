import * as XLSX from "xlsx";
import {
  type TransferSession,
  type UserProfile,
  getItemTotal,
  getSubTotal,
  getSessionTotalQuantity,
} from "./types";
import { formatDateTime, getTransferTypeLabel } from "./utils";

function sanitizeFilename(input: string): string {
  return (
    input
      .replace(/[^a-zA-Z0-9-_\s]/g, "")
      .trim()
      .replace(/\s+/g, "-")
      .toLowerCase() || "inventory-export"
  );
}

function buildRows(session: TransferSession) {
  const rows: Array<{
    Product: string;
    SKU: string;
    Unit: string;
    "Base Count": number;
    "Sub-Notes Breakdown": string;
    "Noted Count": number;
    "Total Count": number;
    "Last Updated": string;
  }> = [];

  for (const item of session.items) {
    const subBreakdown =
      item.subItems.length > 0
        ? item.subItems.map((s) => `${s.note} (${s.quantity})`).join("; ")
        : "—";
    rows.push({
      Product: item.name,
      SKU: item.sku || "—",
      Unit: item.unit,
      "Base Count": item.baseQuantity,
      "Sub-Notes Breakdown": subBreakdown,
      "Noted Count": getSubTotal(item),
      "Total Count": getItemTotal(item),
      "Last Updated": formatDateTime(item.updatedAt),
    });
  }

  return rows;
}

export function exportSessionToExcel(
  session: TransferSession,
  profile: UserProfile
): void {
  const wb = XLSX.utils.book_new();

  // Sheet 1: Summary & Metadata
  const summaryData = [
    ["Inventory Transfer Report", ""],
    ["Session Title", session.title],
    ["Transfer Type", getTransferTypeLabel(session.type)],
    ["Reference / Note", session.reference || "—"],
    ["Created At", formatDateTime(session.createdAt)],
    ["Last Auto-Saved", formatDateTime(session.updatedAt)],
    ["Prepared By", `${profile.fullName} (${profile.role})`],
    ["Company / Warehouse", `${profile.companyName} — ${profile.warehouseLocation}`],
    ["Total Products", session.items.length],
    ["Grand Total Units", getSessionTotalQuantity(session)],
  ];
  const summarySheet = XLSX.utils.aoa_to_sheet(summaryData);
  summarySheet["!cols"] = [{ wch: 24 }, { wch: 44 }];
  XLSX.utils.book_append_sheet(wb, summarySheet, "Summary");

  // Sheet 2: Products Table
  const productRows = buildRows(session);
  const productsSheet = XLSX.utils.json_to_sheet(
    productRows.length > 0
      ? productRows
      : [
          {
            Product: "No products recorded",
            SKU: "",
            Unit: "",
            "Base Count": 0,
            "Sub-Notes Breakdown": "",
            "Noted Count": 0,
            "Total Count": 0,
            "Last Updated": "",
          },
        ]
  );
  productsSheet["!cols"] = [
    { wch: 28 },
    { wch: 14 },
    { wch: 10 },
    { wch: 12 },
    { wch: 38 },
    { wch: 12 },
    { wch: 12 },
    { wch: 22 },
  ];
  XLSX.utils.book_append_sheet(wb, productsSheet, "Products");

  // Sheet 3: Detailed Sub-Notes
  const subRows: Array<{
    Product: string;
    "Sub-Entry Note": string;
    Quantity: number;
    Unit: string;
    "Recorded At": string;
  }> = [];

  for (const item of session.items) {
    for (const sub of item.subItems) {
      subRows.push({
        Product: item.name,
        "Sub-Entry Note": sub.note,
        Quantity: sub.quantity,
        Unit: item.unit,
        "Recorded At": formatDateTime(sub.createdAt),
      });
    }
  }

  if (subRows.length > 0) {
    const subSheet = XLSX.utils.json_to_sheet(subRows);
    subSheet["!cols"] = [
      { wch: 28 },
      { wch: 34 },
      { wch: 12 },
      { wch: 10 },
      { wch: 22 },
    ];
    XLSX.utils.book_append_sheet(wb, subSheet, "Sub-Notes");
  }

  const stamp = new Date(session.createdAt).toISOString().slice(0, 10);
  const filename = `${sanitizeFilename(session.title)}-${stamp}.xlsx`;
  XLSX.writeFile(wb, filename);
}

export function exportSessionToCSV(session: TransferSession): void {
  const rows = buildRows(session);
  const headers = [
    "Session",
    "Type",
    "Created At",
    "Product",
    "SKU",
    "Unit",
    "Base Count",
    "Sub-Notes Breakdown",
    "Noted Count",
    "Total Count",
  ];

  const escapeCsv = (val: string | number) => {
    const str = String(val ?? "");
    if (str.includes(",") || str.includes('"') || str.includes("\n")) {
      return `"${str.replace(/"/g, '""')}"`;
    }
    return str;
  };

  const lines = [
    headers.map(escapeCsv).join(","),
    ...rows.map((r) =>
      [
        session.title,
        getTransferTypeLabel(session.type),
        formatDateTime(session.createdAt),
        r.Product,
        r.SKU,
        r.Unit,
        r["Base Count"],
        r["Sub-Notes Breakdown"],
        r["Noted Count"],
        r["Total Count"],
      ]
        .map(escapeCsv)
        .join(",")
    ),
  ];

  // UTF-8 BOM ensures Excel opens unicode characters properly
  const csvContent = "\uFEFF" + lines.join("\r\n");
  const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  const stamp = new Date(session.createdAt).toISOString().slice(0, 10);
  link.href = url;
  link.download = `${sanitizeFilename(session.title)}-${stamp}.csv`;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

export function exportAllSessionsToExcel(
  sessions: TransferSession[],
  profile: UserProfile
): void {
  const wb = XLSX.utils.book_new();
  const overviewRows = sessions.map((s) => ({
    Title: s.title,
    Type: getTransferTypeLabel(s.type),
    Reference: s.reference || "—",
    "Created At": formatDateTime(s.createdAt),
    Products: s.items.length,
    "Total Quantity": getSessionTotalQuantity(s),
    "Prepared By": profile.fullName,
  }));

  const overviewSheet = XLSX.utils.json_to_sheet(overviewRows);
  overviewSheet["!cols"] = [
    { wch: 28 },
    { wch: 12 },
    { wch: 24 },
    { wch: 22 },
    { wch: 10 },
    { wch: 14 },
    { wch: 20 },
  ];
  XLSX.utils.book_append_sheet(wb, overviewSheet, "All Transfers");

  const lineRows = sessions.flatMap((s) =>
    s.items.map((item) => ({
      Session: s.title,
      Type: getTransferTypeLabel(s.type),
      "Created At": formatDateTime(s.createdAt),
      Product: item.name,
      Unit: item.unit,
      "Base Count": item.baseQuantity,
      "Sub-Notes": item.subItems.map((sub) => `${sub.note} (${sub.quantity})`).join("; ") || "—",
      "Noted Count": getSubTotal(item),
      "Total Count": getItemTotal(item),
    }))
  );

  const linesSheet = XLSX.utils.json_to_sheet(lineRows);
  linesSheet["!cols"] = [
    { wch: 24 },
    { wch: 12 },
    { wch: 22 },
    { wch: 26 },
    { wch: 10 },
    { wch: 12 },
    { wch: 36 },
    { wch: 12 },
    { wch: 12 },
  ];
  XLSX.utils.book_append_sheet(wb, linesSheet, "All Line Items");

  const stamp = new Date().toISOString().slice(0, 10);
  XLSX.writeFile(wb, `stockflow-all-transfers-${stamp}.xlsx`);
}

"use client";

import React, { useMemo, useRef, useState } from "react";
import { AnimatePresence } from "framer-motion";
import {
  Check,
  Clock,
  Cloud,
  Download,
  HardDrive,
  LayoutGrid,
  PackagePlus,
  Pencil,
  Plus,
  Printer,
  Search,
  Trash2,
} from "lucide-react";
import {
  type ProductItem,
  type TransferSession,
  getItemTotal,
  getSessionSubItemCount,
  getSessionTotalQuantity,
} from "@/lib/types";
import type { DbMode, SaveState } from "@/hooks/useInventoryStore";
import {
  formatDateTime,
  getTransferTypeBadgeStyle,
  getTransferTypeLabel,
} from "@/lib/utils";
import { LiquidButton } from "@/components/ui/LiquidButton";
import { AnimatedBlurNumber } from "@/components/ui/AnimatedBlurNumber";
import { QuantityStepper } from "@/components/ui/QuantityStepper";
import { ProductRowCard } from "./ProductRowCard";
import { AddSubModal } from "@/components/modals/AddSubModal";
import { ConfirmDialog } from "@/components/modals/ConfirmDialog";

interface PendingDelete {
  title: string;
  description: string;
  confirmLabel: string;
  action: () => void;
}

const UNIT_OPTIONS = ["pcs", "sets", "boxes", "packs", "kg", "rolls", "units"];

interface CountingWorkspaceProps {
  session: TransferSession | null;
  dbMode: DbMode;
  saveState: SaveState;
  defaultUnit: string;
  knownProductNames: string[];
  knownNotes: string[];
  onCreateSession: () => void;
  onUpdateSessionMeta: (
    sessionId: string,
    patch: Partial<Pick<TransferSession, "title" | "reference" | "type">>
  ) => void;
  onDeleteSession: (sessionId: string) => void;
  onAddProduct: (
    sessionId: string,
    input: { name: string; initialQuantity?: number; unit?: string; sku?: string }
  ) => void;
  onUpdateProductTotal: (sessionId: string, itemId: string, nextTotal: number) => void;
  onUpdateProductMeta: (
    sessionId: string,
    itemId: string,
    patch: Partial<Pick<ProductItem, "name" | "unit" | "sku">>
  ) => void;
  onDeleteProduct: (sessionId: string, itemId: string) => void;
  onAddSubItem: (
    sessionId: string,
    itemId: string,
    input: { note: string; quantity: number }
  ) => void;
  onUpdateSubItem: (
    sessionId: string,
    itemId: string,
    subId: string,
    patch: { note?: string; quantity?: number }
  ) => void;
  onDeleteSubItem: (sessionId: string, itemId: string, subId: string) => void;
  onViewAll: () => void;
  onExportExcel: () => void;
  onPrint: () => void;
}

export function CountingWorkspace({
  session,
  dbMode,
  saveState,
  defaultUnit,
  knownProductNames,
  knownNotes,
  onCreateSession,
  onUpdateSessionMeta,
  onDeleteSession,
  onAddProduct,
  onUpdateProductTotal,
  onUpdateProductMeta,
  onDeleteProduct,
  onAddSubItem,
  onUpdateSubItem,
  onDeleteSubItem,
  onViewAll,
  onExportExcel,
  onPrint,
}: CountingWorkspaceProps) {
  const [productName, setProductName] = useState("");
  const [initialQty, setInitialQty] = useState(1);
  const [unit, setUnit] = useState(defaultUnit || "pcs");
  const [filterQuery, setFilterQuery] = useState("");
  const [subModalItemId, setSubModalItemId] = useState<string | null>(null);
  const [pendingDelete, setPendingDelete] = useState<PendingDelete | null>(null);
  const [editingTitle, setEditingTitle] = useState(false);
  const [titleDraft, setTitleDraft] = useState("");
  const [refDraft, setRefDraft] = useState("");
  const nameInputRef = useRef<HTMLInputElement | null>(null);

  const subModalProduct = useMemo(
    () => session?.items.find((i) => i.id === subModalItemId) ?? null,
    [session, subModalItemId]
  );

  const filteredItems = useMemo(() => {
    if (!session) return [];
    const q = filterQuery.trim().toLowerCase();
    if (!q) return session.items;
    return session.items.filter(
      (item) =>
        item.name.toLowerCase().includes(q) ||
        (item.sku && item.sku.toLowerCase().includes(q)) ||
        item.subItems.some((sub) => sub.note.toLowerCase().includes(q))
    );
  }, [session, filterQuery]);

  if (!session) {
    return (
      <div className="mac-group rounded-xl p-10 text-center max-w-md mx-auto mt-10">
        <PackagePlus
          aria-hidden="true"
          className="h-7 w-7 mx-auto text-[var(--ink-muted)] mb-3"
          strokeWidth={1.6}
        />
        <h1 className="text-[17px] font-semibold tracking-[-0.02em] text-[var(--ink)]">
          No transfer selected
        </h1>
        <p className="text-[13px] text-[var(--ink-muted)] mt-1.5 mb-5">
          Create a Stock In database with automatic date & time to start counting.
        </p>
        <LiquidButton variant="primary" size="md" onClick={onCreateSession}>
          <Plus aria-hidden="true" className="h-4 w-4" />
          New Stock In
        </LiquidButton>
      </div>
    );
  }

  const badge = getTransferTypeBadgeStyle(session.type);
  const grandTotal = getSessionTotalQuantity(session);
  const totalSubCount = getSessionSubItemCount(session);

  const handleAddProductSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!productName.trim()) {
      nameInputRef.current?.focus();
      return;
    }
    onAddProduct(session.id, {
      name: productName,
      initialQuantity: initialQty,
      unit,
    });
    setProductName("");
    setInitialQty(1);
    nameInputRef.current?.focus();
  };

  const startTitleEdit = () => {
    setTitleDraft(session.title);
    setRefDraft(session.reference ?? "");
    setEditingTitle(true);
  };

  const commitTitleEdit = () => {
    if (titleDraft.trim()) {
      onUpdateSessionMeta(session.id, {
        title: titleDraft.trim(),
        reference: refDraft.trim(),
      });
    }
    setEditingTitle(false);
  };

  return (
    <div className="space-y-6">
      {/* Clean macOS Document Header (Directly on canvas — no wrapper card) */}
      <section className="flex flex-col md:flex-row md:items-end justify-between gap-4 pb-5 border-b border-[var(--hairline)]">
        <div className="min-w-0 flex-1">
          {/* Inline Meta Row */}
          <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-[var(--ink-muted)] mb-1.5">
            <span className="inline-flex items-center gap-1.5 font-medium text-[var(--ink-secondary)]">
              <span aria-hidden="true" className={`h-2 w-2 rounded-full ${badge.dot}`} />
              {getTransferTypeLabel(session.type)}
            </span>
            <span aria-hidden="true" className="opacity-40">·</span>
            <span className="inline-flex items-center gap-1 font-mono tabular-nums">
              <Clock aria-hidden="true" className="h-3 w-3 opacity-70" />
              {formatDateTime(session.createdAt)}
            </span>
            <span
              aria-live="polite"
              className="lg:hidden inline-flex items-center gap-1 text-[11px]"
            >
              <span aria-hidden="true" className="opacity-40">·</span>
              {dbMode === "neon" ? (
                <Cloud aria-hidden="true" className="h-3 w-3 text-emerald-500" />
              ) : (
                <HardDrive aria-hidden="true" className="h-3 w-3" />
              )}
              {saveState === "saving" ? "Saving…" : "Saved"}
            </span>
          </div>

          {/* Editable Title */}
          {editingTitle ? (
            <div className="flex flex-wrap items-center gap-2 mt-1">
              <input
                type="text"
                aria-label="Transfer title"
                value={titleDraft}
                onChange={(e) => setTitleDraft(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter") commitTitleEdit();
                  if (e.key === "Escape") setEditingTitle(false);
                }}
                autoFocus
                className="mac-input flex-1 min-w-[200px] h-9 px-3 rounded-lg text-base sm:text-sm font-semibold"
              />
              <input
                type="text"
                aria-label="Reference note"
                value={refDraft}
                onChange={(e) => setRefDraft(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter") commitTitleEdit();
                }}
                placeholder="Reference or dock…"
                className="mac-input w-full sm:w-44 h-9 px-3 rounded-lg text-base sm:text-xs"
              />
              <LiquidButton variant="primary" size="sm" onClick={commitTitleEdit}>
                <Check aria-hidden="true" className="h-3.5 w-3.5" />
                Save
              </LiquidButton>
            </div>
          ) : (
            <div className="flex items-center gap-1.5">
              <h1 className="text-[22px] sm:text-[26px] font-semibold tracking-[-0.03em] text-[var(--ink)] leading-tight text-balance truncate">
                {session.title}
              </h1>
              <LiquidButton
                variant="subtle"
                size="icon"
                onClick={startTitleEdit}
                aria-label="Rename transfer"
                className="h-7 w-7 shrink-0 text-[var(--ink-muted)]"
              >
                <Pencil aria-hidden="true" className="h-3.5 w-3.5" strokeWidth={1.75} />
              </LiquidButton>
            </div>
          )}

          {!editingTitle && session.reference && (
            <p className="text-[13px] text-[var(--ink-muted)] mt-0.5">{session.reference}</p>
          )}
        </div>

        {/* Right Summary & Actions */}
        <div className="flex flex-wrap items-center justify-between md:justify-end gap-4">
          <div className="flex items-baseline gap-4">
            <div>
              <span className="text-[11px] text-[var(--ink-muted)] block">Items</span>
              <span className="text-[17px] font-semibold font-mono text-[var(--ink)] tabular-nums">
                <AnimatedBlurNumber value={session.items.length} />
              </span>
            </div>
            <div className="h-6 w-px bg-[var(--hairline)] self-center" />
            <div>
              <span className="text-[11px] text-[var(--ink-muted)] block">Total</span>
              <span className="text-[17px] font-semibold font-mono text-[var(--accent)] tabular-nums">
                <AnimatedBlurNumber value={grandTotal} />
              </span>
            </div>
          </div>

          <div className="flex items-center gap-1.5">
            <LiquidButton
              variant="glass"
              size="sm"
              onClick={onExportExcel}
              title="Export to Excel (.xlsx)"
              className="hidden sm:inline-flex"
            >
              <Download aria-hidden="true" className="h-3.5 w-3.5" strokeWidth={1.8} />
              Excel
            </LiquidButton>
            <LiquidButton
              variant="glass"
              size="icon"
              onClick={onPrint}
              title="Print report"
              aria-label="Print report"
              className="hidden sm:inline-flex"
            >
              <Printer aria-hidden="true" className="h-3.5 w-3.5" strokeWidth={1.8} />
            </LiquidButton>
            <LiquidButton variant="primary" size="md" onClick={onViewAll}>
              <LayoutGrid aria-hidden="true" className="h-3.5 w-3.5" strokeWidth={1.9} />
              View All
            </LiquidButton>
          </div>
        </div>
      </section>

      {/* Inline Add Product Composer */}
      <form
        onSubmit={handleAddProductSubmit}
        className="mac-group rounded-xl p-3 sm:p-2.5 flex flex-col md:flex-row items-stretch md:items-center gap-2.5 sm:gap-2"
      >
        <div className="relative flex-1 min-w-0">
          <PackagePlus
            aria-hidden="true"
            className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-[var(--ink-muted)]"
            strokeWidth={1.75}
          />
          <input
            ref={nameInputRef}
            type="text"
            name="productName"
            aria-label="Product name"
            list="known-product-names"
            value={productName}
            onChange={(e) => setProductName(e.target.value)}
            placeholder="Add a product (e.g. Spring Assemblies)…"
            enterKeyHint="done"
            className="mac-input w-full h-11 md:h-9 pl-9 pr-3 rounded-lg text-base sm:text-[13px] font-medium"
          />
          <datalist id="known-product-names">
            {knownProductNames.map((n) => (
              <option key={n} value={n} />
            ))}
          </datalist>
        </div>

        <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between md:justify-end gap-2">
          <div className="flex items-center justify-between sm:justify-start gap-2">
            <select
              aria-label="Product unit"
              value={unit}
              onChange={(e) => setUnit(e.target.value)}
              className="mac-input h-11 sm:h-9 px-3 sm:px-2.5 rounded-lg text-base sm:text-xs font-medium cursor-pointer"
            >
              {UNIT_OPTIONS.map((u) => (
                <option key={u} value={u}>
                  {u}
                </option>
              ))}
            </select>

            <QuantityStepper
              value={initialQty}
              min={0}
              onChange={setInitialQty}
              size="sm"
              ariaLabel="Initial count"
            />
          </div>

          <LiquidButton
            type="submit"
            variant="primary"
            size="md"
            className="w-full sm:w-auto shrink-0"
          >
            <Plus aria-hidden="true" className="h-4 w-4 sm:h-3.5 sm:w-3.5" strokeWidth={2.2} />
            Add Product
          </LiquidButton>
        </div>
      </form>

      {/* Section Header & Search */}
      <div className="space-y-2.5">
        {session.items.length > 0 && (
          <div className="flex flex-wrap items-center justify-between gap-2 px-0.5">
            <div className="text-xs text-[var(--ink-muted)] tabular-nums">
              {session.items.length} {session.items.length === 1 ? "product" : "products"}
              {totalSubCount > 0 ? ` · ${totalSubCount} sub-${totalSubCount === 1 ? "note" : "notes"}` : ""}
            </div>

            <div className="flex items-center gap-2">
              {session.items.length > 2 && (
                <div className="relative">
                  <Search
                    aria-hidden="true"
                    className="pointer-events-none absolute left-2.5 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-[var(--ink-muted)]"
                  />
                  <input
                    type="search"
                    aria-label="Filter products or sub-notes"
                    value={filterQuery}
                    onChange={(e) => setFilterQuery(e.target.value)}
                    placeholder="Filter…"
                    className="mac-input h-8 w-40 sm:w-52 pl-8 pr-2.5 rounded-lg text-base sm:text-xs"
                  />
                </div>
              )}

              <LiquidButton
                variant="subtle"
                size="xs"
                onClick={() =>
                  setPendingDelete({
                    title: "Delete Transfer?",
                    description: `“${session.title}” (${session.items.length} ${
                      session.items.length === 1 ? "product" : "products"
                    }, ${grandTotal} total units) will be deleted from your database.`,
                    confirmLabel: "Delete Transfer",
                    action: () => onDeleteSession(session.id),
                  })
                }
                className="text-[var(--ink-muted)] hover:text-rose-600 dark:hover:text-rose-400"
              >
                <Trash2 aria-hidden="true" className="h-3.5 w-3.5" strokeWidth={1.75} />
                <span className="hidden sm:inline">Delete Transfer</span>
              </LiquidButton>
            </div>
          </div>
        )}

        {/* Unified macOS Inset Grouped List (no overflow-hidden so Quick Adjust popovers never clip) */}
        {filteredItems.length > 0 ? (
          <div className="mac-group rounded-xl divide-y divide-[var(--hairline)] [&>*:first-child]:rounded-t-xl [&>*:last-child]:rounded-b-xl">
            <AnimatePresence initial={false}>
              {filteredItems.map((item) => (
                <ProductRowCard
                  key={item.id}
                  item={item}
                  onUpdateTotal={(nextTotal) =>
                    onUpdateProductTotal(session.id, item.id, nextTotal)
                  }
                  onUpdateMeta={(patch) => onUpdateProductMeta(session.id, item.id, patch)}
                  onDelete={() =>
                    setPendingDelete({
                      title: "Remove Product?",
                      description: `Remove “${item.name}” (${getItemTotal(item)} ${item.unit}${
                        item.subItems.length > 0
                          ? ` including ${item.subItems.length} sub-${
                              item.subItems.length === 1 ? "note" : "notes"
                            }`
                          : ""
                      }) from this transfer?`,
                      confirmLabel: "Remove Product",
                      action: () => onDeleteProduct(session.id, item.id),
                    })
                  }
                  onOpenAddSub={() => setSubModalItemId(item.id)}
                  onUpdateSub={(subId, patch) =>
                    onUpdateSubItem(session.id, item.id, subId, patch)
                  }
                  onDeleteSub={(subId) => {
                    const sub = item.subItems.find((s) => s.id === subId);
                    setPendingDelete({
                      title: "Remove Sub-Entry?",
                      description: sub
                        ? `Remove note “${sub.note}” (${sub.quantity} ${item.unit}) from ${item.name}? This will also subtract ${sub.quantity} from the main total.`
                        : `Remove this sub-entry from ${item.name}?`,
                      confirmLabel: "Remove Note",
                      action: () => onDeleteSubItem(session.id, item.id, subId),
                    });
                  }}
                />
              ))}
            </AnimatePresence>
          </div>
        ) : session.items.length === 0 ? (
          <div className="mac-group rounded-xl px-6 py-10 text-center">
            <h2 className="text-[14px] font-semibold text-[var(--ink)]">
              Ready to count
            </h2>
            <p className="text-[13px] text-[var(--ink-muted)] mt-1 max-w-sm mx-auto">
              Enter a product above and press Enter. Use + / − or tap any number to type
              directly, and tap Add Sub for labeled batches like “Upcountry”.
            </p>
          </div>
        ) : (
          <div className="mac-group rounded-xl px-6 py-8 text-center text-[13px] text-[var(--ink-muted)]">
            No products or sub-notes match “{filterQuery}”.
          </div>
        )}
      </div>

      {/* Add Sub-Entry Modal */}
      <AddSubModal
        open={Boolean(subModalProduct)}
        product={subModalProduct}
        suggestedNotes={knownNotes}
        onClose={() => setSubModalItemId(null)}
        onConfirm={(note, quantity) => {
          if (subModalProduct) {
            onAddSubItem(session.id, subModalProduct.id, { note, quantity });
          }
        }}
      />

      {/* Delete Confirmation Alert Dialog */}
      <ConfirmDialog
        open={Boolean(pendingDelete)}
        title={pendingDelete?.title ?? "Confirm Delete"}
        description={pendingDelete?.description ?? ""}
        confirmLabel={pendingDelete?.confirmLabel ?? "Delete"}
        onCancel={() => setPendingDelete(null)}
        onConfirm={() => pendingDelete?.action()}
      />
    </div>
  );
}

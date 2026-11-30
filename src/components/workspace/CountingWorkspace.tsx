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
  Sparkles,
  Trash2,
} from "lucide-react";
import {
  type ProductItem,
  type TransferSession,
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
      <div className="glass-panel rounded-3xl p-8 sm:p-12 text-center max-w-lg mx-auto mt-8">
        <div className="mx-auto mb-4 h-12 w-12 rounded-2xl bg-[var(--accent)]/12 text-[var(--accent)] flex items-center justify-center">
          <PackagePlus className="h-6 w-6" />
        </div>
        <h2 className="text-xl font-semibold tracking-[-0.02em] text-[var(--ink)]">
          Start your first Stock In
        </h2>
        <p className="text-sm text-[var(--ink-muted)] mt-2 mb-6">
          Create a transfer database with automatic date & time, count products with live
          sub-notes, and switch to Graph, Sheet, or List views anytime.
        </p>
        <LiquidButton variant="primary" size="lg" onClick={onCreateSession}>
          <Plus className="h-4 w-4" />
          New Stock In Database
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
    <div className="space-y-4 sm:space-y-5">
      {/* Session Header Card */}
      <section className="glass-panel rounded-3xl p-4 sm:p-5">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="min-w-0 flex-1">
            {/* Top row: Type Pill + Timestamp + Auto-save status */}
            <div className="flex flex-wrap items-center gap-2 mb-2">
              <span
                className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-semibold border ${badge.bg} ${badge.text}`}
              >
                <span className={`h-1.5 w-1.5 rounded-full ${badge.dot}`} />
                {getTransferTypeLabel(session.type)}
              </span>

              <span className="inline-flex items-center gap-1.5 text-xs font-mono text-[var(--ink-muted)] tabular-nums">
                <Clock className="h-3.5 w-3.5 opacity-75" />
                {formatDateTime(session.createdAt)}
              </span>

              <span className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-full text-[11px] font-medium bg-slate-900/[0.04] dark:bg-white/[0.06] text-[var(--ink-muted)]">
                {dbMode === "neon" ? (
                  <Cloud className="h-3 w-3 text-emerald-500" />
                ) : (
                  <HardDrive className="h-3 w-3 text-sky-500" />
                )}
                {saveState === "saving"
                  ? "Auto-saving…"
                  : saveState === "error"
                    ? "Saved locally"
                    : dbMode === "neon"
                      ? "Auto-saved to Cloud"
                      : "Auto-saved"}
              </span>
            </div>

            {/* Editable Title */}
            {editingTitle ? (
              <div className="flex flex-wrap items-center gap-2 mt-1">
                <input
                  type="text"
                  value={titleDraft}
                  onChange={(e) => setTitleDraft(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter") commitTitleEdit();
                    if (e.key === "Escape") setEditingTitle(false);
                  }}
                  autoFocus
                  className="flex-1 min-w-[200px] h-10 px-3 rounded-xl bg-white/90 dark:bg-slate-900/90 border border-[var(--accent)]/60 text-base font-semibold text-[var(--ink)] outline-none"
                />
                <input
                  type="text"
                  value={refDraft}
                  onChange={(e) => setRefDraft(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter") commitTitleEdit();
                  }}
                  placeholder="Reference / dock"
                  className="w-full sm:w-48 h-10 px-3 rounded-xl bg-white/90 dark:bg-slate-900/90 border border-[var(--hairline)] text-base sm:text-sm text-[var(--ink)] outline-none"
                />
                <LiquidButton variant="primary" size="sm" onClick={commitTitleEdit}>
                  <Check className="h-4 w-4" />
                  Done
                </LiquidButton>
              </div>
            ) : (
              <div className="flex items-center gap-2 group">
                <h1 className="text-xl sm:text-2xl font-bold tracking-[-0.025em] text-[var(--ink)] truncate">
                  {session.title}
                </h1>
                <button
                  type="button"
                  onClick={startTitleEdit}
                  aria-label="Edit transfer title"
                  className="p-1.5 rounded-lg text-[var(--ink-muted)] hover:text-[var(--ink)] hover:bg-slate-900/[0.05] dark:hover:bg-white/[0.08] transition-colors cursor-pointer"
                >
                  <Pencil className="h-3.5 w-3.5" />
                </button>
              </div>
            )}

            {!editingTitle && session.reference && (
              <p className="text-xs sm:text-[13px] text-[var(--ink-muted)] mt-0.5">
                {session.reference}
              </p>
            )}
          </div>

          {/* Live Summary & Primary Actions */}
          <div className="flex flex-wrap items-center justify-between lg:justify-end gap-3 pt-3 lg:pt-0 border-t lg:border-t-0 border-[var(--hairline)]">
            <div className="flex items-center gap-4 pr-1">
              <div>
                <div className="text-[11px] font-medium text-[var(--ink-muted)]">
                  Products
                </div>
                <div className="text-lg font-bold font-mono text-[var(--ink)] leading-tight">
                  <AnimatedBlurNumber value={session.items.length} />
                </div>
              </div>
              <div className="h-7 w-px bg-[var(--hairline)]" />
              <div>
                <div className="text-[11px] font-medium text-[var(--ink-muted)]">
                  Total Count
                </div>
                <div className="text-lg font-bold font-mono text-[var(--accent)] leading-tight">
                  <AnimatedBlurNumber value={grandTotal} />
                </div>
              </div>
            </div>

            <div className="flex items-center gap-2">
              <LiquidButton
                variant="glass"
                size="sm"
                onClick={onExportExcel}
                title="Export this transfer to Excel"
                className="hidden sm:inline-flex"
              >
                <Download className="h-3.5 w-3.5" />
                Excel
              </LiquidButton>
              <LiquidButton
                variant="glass"
                size="icon"
                onClick={onPrint}
                title="Print stock report"
                aria-label="Print stock report"
                className="hidden sm:inline-flex"
              >
                <Printer className="h-4 w-4" />
              </LiquidButton>
              <LiquidButton variant="primary" size="md" onClick={onViewAll}>
                <LayoutGrid className="h-4 w-4" />
                View All
              </LiquidButton>
            </div>
          </div>
        </div>
      </section>

      {/* Fast Add Product Composer */}
      <form
        onSubmit={handleAddProductSubmit}
        className="glass-panel rounded-3xl p-3.5 sm:p-4"
      >
        <div className="flex flex-col md:flex-row items-stretch md:items-center gap-2.5">
          <div className="relative flex-1 min-w-0">
            <PackagePlus className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-[var(--ink-muted)]" />
            <input
              ref={nameInputRef}
              type="text"
              list="known-product-names"
              value={productName}
              onChange={(e) => setProductName(e.target.value)}
              placeholder="Add product name (e.g. Spring Assemblies)…"
              enterKeyHint="done"
              className="w-full h-11 pl-10 pr-3.5 rounded-2xl bg-white/80 dark:bg-slate-900/70 border border-[var(--hairline)] focus:border-[var(--accent)] text-base sm:text-sm font-medium text-[var(--ink)] placeholder:text-[var(--ink-muted)]/75 outline-none transition-colors"
            />
            <datalist id="known-product-names">
              {knownProductNames.map((n) => (
                <option key={n} value={n} />
              ))}
            </datalist>
          </div>

          <div className="flex items-center justify-between md:justify-end gap-2 flex-wrap sm:flex-nowrap">
            <select
              aria-label="Unit"
              value={unit}
              onChange={(e) => setUnit(e.target.value)}
              className="h-11 px-3 rounded-2xl bg-white/75 dark:bg-slate-900/70 border border-[var(--hairline)] text-base sm:text-xs font-medium text-[var(--ink-secondary)] outline-none cursor-pointer"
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
              ariaLabel="Initial product count"
            />

            <LiquidButton
              type="submit"
              variant="primary"
              size="md"
              className="h-11 px-4 flex-1 sm:flex-none"
            >
              <Plus className="h-4 w-4" />
              Add Product
            </LiquidButton>
          </div>
        </div>
      </form>

      {/* Product List Toolbar (shows search when there are items) */}
      {session.items.length > 0 && (
        <div className="flex flex-wrap items-center justify-between gap-2 px-1">
          <div className="flex items-center gap-2 text-xs text-[var(--ink-muted)]">
            <span className="font-medium text-[var(--ink-secondary)]">
              {session.items.length} {session.items.length === 1 ? "line item" : "line items"}
            </span>
            {totalSubCount > 0 && (
              <>
                <span>·</span>
                <span>
                  {totalSubCount} sub-{totalSubCount === 1 ? "note" : "notes"}
                </span>
              </>
            )}
          </div>

          <div className="flex items-center gap-2">
            {session.items.length > 2 && (
              <div className="relative">
                <Search className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-[var(--ink-muted)]" />
                <input
                  type="search"
                  value={filterQuery}
                  onChange={(e) => setFilterQuery(e.target.value)}
                  placeholder="Filter items or notes…"
                  className="h-8 w-44 sm:w-56 pl-8 pr-3 rounded-xl bg-white/65 dark:bg-slate-900/55 border border-[var(--hairline)] focus:border-[var(--accent)] text-base sm:text-xs text-[var(--ink)] placeholder:text-[var(--ink-muted)] outline-none"
                />
              </div>
            )}

            <LiquidButton
              variant="subtle"
              size="xs"
              onClick={() => onDeleteSession(session.id)}
              className="text-[var(--ink-muted)] hover:text-rose-600 dark:hover:text-rose-400"
            >
              <Trash2 className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">Delete Session</span>
            </LiquidButton>
          </div>
        </div>
      )}

      {/* Products List */}
      <div className="space-y-2.5">
        <AnimatePresence initial={false}>
          {filteredItems.map((item) => (
            <ProductRowCard
              key={item.id}
              item={item}
              onUpdateTotal={(nextTotal) =>
                onUpdateProductTotal(session.id, item.id, nextTotal)
              }
              onUpdateMeta={(patch) => onUpdateProductMeta(session.id, item.id, patch)}
              onDelete={() => onDeleteProduct(session.id, item.id)}
              onOpenAddSub={() => setSubModalItemId(item.id)}
              onUpdateSub={(subId, patch) =>
                onUpdateSubItem(session.id, item.id, subId, patch)
              }
              onDeleteSub={(subId) => onDeleteSubItem(session.id, item.id, subId)}
            />
          ))}
        </AnimatePresence>

        {session.items.length === 0 && (
          <div className="glass-panel rounded-3xl p-8 text-center">
            <div className="mx-auto mb-3 h-10 w-10 rounded-2xl bg-[var(--accent)]/10 text-[var(--accent)] flex items-center justify-center">
              <Sparkles className="h-5 w-5" />
            </div>
            <h3 className="text-sm font-semibold text-[var(--ink)]">
              Ready to count
            </h3>
            <p className="text-xs text-[var(--ink-muted)] mt-1 max-w-sm mx-auto">
              Type a product above and tap <strong>Add Product</strong>. Use{" "}
              <strong>+ / −</strong>, tap the number to type directly, or tap{" "}
              <strong>Add Sub</strong> to tag specific batches like &ldquo;Upcountry&rdquo;.
            </p>
          </div>
        )}

        {session.items.length > 0 && filteredItems.length === 0 && (
          <div className="glass-panel rounded-2xl p-6 text-center text-sm text-[var(--ink-muted)]">
            No products or sub-notes match &ldquo;{filterQuery}&rdquo;.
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
    </div>
  );
}

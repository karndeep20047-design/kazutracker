"use client";

import React, { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Check, Minus, Pencil, Plus, PlusCircle, Tag, Trash2, X } from "lucide-react";
import { type ProductItem, getItemTotal, getSubTotal } from "@/lib/types";
import { LiquidButton } from "@/components/ui/LiquidButton";
import { QuantityStepper } from "@/components/ui/QuantityStepper";
import { AnimatedBlurNumber } from "@/components/ui/AnimatedBlurNumber";

interface ProductRowCardProps {
  item: ProductItem;
  onUpdateTotal: (nextTotal: number) => void;
  onUpdateMeta: (patch: Partial<Pick<ProductItem, "name" | "unit" | "sku">>) => void;
  onDelete: () => void;
  onOpenAddSub: () => void;
  onUpdateSub: (subId: string, patch: { note?: string; quantity?: number }) => void;
  onDeleteSub: (subId: string) => void;
}

export function ProductRowCard({
  item,
  onUpdateTotal,
  onUpdateMeta,
  onDelete,
  onOpenAddSub,
  onUpdateSub,
  onDeleteSub,
}: ProductRowCardProps) {
  const [editingMeta, setEditingMeta] = useState(false);
  const [draftName, setDraftName] = useState(item.name);
  const [draftUnit, setDraftUnit] = useState(item.unit);

  const total = getItemTotal(item);
  const subTotal = getSubTotal(item);

  const saveMeta = () => {
    const cleanName = draftName.trim();
    if (cleanName) {
      onUpdateMeta({ name: cleanName, unit: draftUnit.trim() || "pcs" });
    } else {
      setDraftName(item.name);
    }
    setEditingMeta(false);
  };

  return (
    <motion.div
      layout="position"
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, scale: 0.97 }}
      transition={{ duration: 0.22, ease: [0.23, 1, 0.32, 1] }}
      className="glass-panel rounded-2xl p-3.5 sm:p-4 transition-colors"
    >
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        {/* Product identity */}
        <div className="min-w-0 flex-1">
          {editingMeta ? (
            <div className="flex flex-wrap items-center gap-2">
              <input
                type="text"
                value={draftName}
                onChange={(e) => setDraftName(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter") saveMeta();
                  if (e.key === "Escape") {
                    setDraftName(item.name);
                    setEditingMeta(false);
                  }
                }}
                autoFocus
                className="flex-1 min-w-[160px] h-9 px-3 rounded-xl bg-white/90 dark:bg-slate-900/90 border border-[var(--accent)]/60 text-base sm:text-sm font-medium text-[var(--ink)] outline-none"
              />
              <input
                type="text"
                value={draftUnit}
                onChange={(e) => setDraftUnit(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter") saveMeta();
                }}
                placeholder="unit"
                className="w-20 h-9 px-2.5 rounded-xl bg-white/90 dark:bg-slate-900/90 border border-[var(--hairline)] text-base sm:text-xs font-medium text-[var(--ink)] outline-none"
              />
              <LiquidButton variant="primary" size="icon" onClick={saveMeta} aria-label="Save name" className="h-9 w-9">
                <Check className="h-4 w-4" />
              </LiquidButton>
              <LiquidButton
                variant="subtle"
                size="icon"
                onClick={() => {
                  setDraftName(item.name);
                  setDraftUnit(item.unit);
                  setEditingMeta(false);
                }}
                aria-label="Cancel editing"
                className="h-9 w-9"
              >
                <X className="h-4 w-4" />
              </LiquidButton>
            </div>
          ) : (
            <div className="flex items-start justify-between sm:justify-start gap-2">
              <div className="min-w-0">
                <div className="flex items-center gap-2 flex-wrap">
                  <h3 className="text-[15px] sm:text-[16px] font-semibold tracking-[-0.015em] text-[var(--ink)] break-words">
                    {item.name}
                  </h3>
                  <span className="inline-flex items-center px-2 py-0.5 rounded-md text-[11px] font-medium bg-slate-900/[0.05] dark:bg-white/[0.08] text-[var(--ink-muted)]">
                    {item.unit}
                  </span>
                  {item.sku && (
                    <span className="font-mono text-[11px] text-[var(--ink-muted)]">
                      {item.sku}
                    </span>
                  )}
                </div>

                {subTotal > 0 && (
                  <p className="text-xs text-[var(--ink-muted)] mt-1 tabular-nums">
                    {item.baseQuantity} general + {subTotal} across {item.subItems.length}{" "}
                    {item.subItems.length === 1 ? "note" : "notes"}
                  </p>
                )}
              </div>

              {/* Mobile quick edit/delete icons */}
              <div className="flex sm:hidden items-center gap-1 shrink-0">
                <LiquidButton
                  variant="subtle"
                  size="icon"
                  onClick={() => {
                    setDraftName(item.name);
                    setDraftUnit(item.unit);
                    setEditingMeta(true);
                  }}
                  aria-label={`Edit ${item.name}`}
                  className="h-8 w-8"
                >
                  <Pencil className="h-3.5 w-3.5" />
                </LiquidButton>
                <LiquidButton
                  variant="subtle"
                  size="icon"
                  onClick={onDelete}
                  aria-label={`Remove ${item.name}`}
                  className="h-8 w-8 hover:text-rose-600 dark:hover:text-rose-400"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </LiquidButton>
              </div>
            </div>
          )}
        </div>

        {/* Counter & Actions */}
        <div className="flex items-center justify-between sm:justify-end gap-2 sm:gap-2.5 flex-wrap">
          <LiquidButton
            variant="glass"
            size="sm"
            onClick={onOpenAddSub}
            className="h-10 sm:h-10 px-3 text-xs sm:text-[13px]"
          >
            <PlusCircle className="h-3.5 w-3.5 text-[var(--accent)]" />
            Add Sub
          </LiquidButton>

          <QuantityStepper
            value={total}
            min={subTotal}
            onChange={onUpdateTotal}
            ariaLabel={`${item.name} quantity`}
          />

          {/* Desktop subtle edit / delete */}
          <div className="hidden sm:flex items-center gap-0.5 pl-0.5">
            <LiquidButton
              variant="subtle"
              size="icon"
              onClick={() => {
                setDraftName(item.name);
                setDraftUnit(item.unit);
                setEditingMeta(true);
              }}
              aria-label={`Edit ${item.name}`}
              className="h-8 w-8"
            >
              <Pencil className="h-3.5 w-3.5" />
            </LiquidButton>
            <LiquidButton
              variant="subtle"
              size="icon"
              onClick={onDelete}
              aria-label={`Remove ${item.name}`}
              className="h-8 w-8 hover:text-rose-600 dark:hover:text-rose-400"
            >
              <Trash2 className="h-3.5 w-3.5" />
            </LiquidButton>
          </div>
        </div>
      </div>

      {/* Sub-entries strip */}
      <AnimatePresence initial={false}>
        {item.subItems.length > 0 && (
          <motion.div
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: "auto" }}
            exit={{ opacity: 0, height: 0 }}
            transition={{ duration: 0.2, ease: [0.23, 1, 0.32, 1] }}
            className="overflow-hidden"
          >
            <div className="mt-3 pt-3 border-t border-[var(--hairline)] flex flex-wrap items-center gap-2">
              {item.subItems.map((sub) => (
                <motion.div
                  key={sub.id}
                  layout
                  initial={{ opacity: 0, scale: 0.94 }}
                  animate={{ opacity: 1, scale: 1 }}
                  exit={{ opacity: 0, scale: 0.92 }}
                  className="inline-flex items-center gap-1.5 pl-2.5 pr-1.5 py-1 rounded-xl bg-sky-500/[0.08] dark:bg-sky-400/[0.11] border border-sky-500/20 text-xs text-[var(--ink)]"
                >
                  <Tag className="h-3 w-3 text-sky-600 dark:text-sky-400 shrink-0" />
                  <span className="font-medium max-w-[180px] truncate" title={sub.note}>
                    {sub.note}
                  </span>
                  <span className="text-[var(--ink-muted)]">·</span>
                  <span className="font-mono font-semibold text-sky-700 dark:text-sky-300 tabular-nums">
                    <AnimatedBlurNumber value={sub.quantity} />
                  </span>

                  <div className="inline-flex items-center gap-0.5 ml-1 pl-1 border-l border-sky-500/20">
                    <button
                      type="button"
                      onClick={() =>
                        sub.quantity > 1
                          ? onUpdateSub(sub.id, { quantity: sub.quantity - 1 })
                          : onDeleteSub(sub.id)
                      }
                      aria-label={`Decrease ${sub.note}`}
                      className="h-5 w-5 inline-flex items-center justify-center rounded-md hover:bg-sky-500/15 active:scale-90 transition-transform cursor-pointer"
                    >
                      <Minus className="h-2.5 w-2.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => onUpdateSub(sub.id, { quantity: sub.quantity + 1 })}
                      aria-label={`Increase ${sub.note}`}
                      className="h-5 w-5 inline-flex items-center justify-center rounded-md hover:bg-sky-500/15 active:scale-90 transition-transform cursor-pointer"
                    >
                      <Plus className="h-2.5 w-2.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => onDeleteSub(sub.id)}
                      aria-label={`Remove note ${sub.note}`}
                      className="h-5 w-5 inline-flex items-center justify-center rounded-md text-[var(--ink-muted)] hover:text-rose-600 dark:hover:text-rose-400 hover:bg-rose-500/10 active:scale-90 transition-transform cursor-pointer"
                    >
                      <X className="h-3 w-3" />
                    </button>
                  </div>
                </motion.div>
              ))}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </motion.div>
  );
}

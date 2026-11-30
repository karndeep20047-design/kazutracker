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
      initial={{ opacity: 0, y: 6 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -4 }}
      transition={{ duration: 0.18, ease: [0.23, 1, 0.32, 1] }}
      className="group px-4 py-3.5 transition-colors hover:bg-[var(--surface-subtle)]"
    >
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        {/* Product Name & Breakdown */}
        <div className="min-w-0 flex-1">
          {editingMeta ? (
            <div className="flex flex-wrap items-center gap-2">
              <input
                type="text"
                aria-label="Product name"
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
                className="mac-input flex-1 min-w-[160px] h-9 px-3 rounded-lg text-base sm:text-[13px] font-medium"
              />
              <input
                type="text"
                aria-label="Unit"
                value={draftUnit}
                onChange={(e) => setDraftUnit(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter") saveMeta();
                }}
                placeholder="unit"
                className="mac-input w-20 h-9 px-2.5 rounded-lg text-base sm:text-xs font-medium"
              />
              <LiquidButton variant="primary" size="icon" onClick={saveMeta} aria-label="Save changes">
                <Check aria-hidden="true" className="h-3.5 w-3.5" />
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
              >
                <X aria-hidden="true" className="h-3.5 w-3.5" />
              </LiquidButton>
            </div>
          ) : (
            <div className="flex items-start justify-between sm:justify-start gap-2">
              <div className="min-w-0">
                <div className="flex items-baseline gap-2 flex-wrap">
                  <h3 className="text-[14px] sm:text-[15px] font-semibold tracking-[-0.015em] text-[var(--ink)] break-words">
                    {item.name}
                  </h3>
                  <span className="text-xs text-[var(--ink-muted)]">{item.unit}</span>
                  {item.sku && (
                    <span className="font-mono text-[11px] text-[var(--ink-muted)]">
                      {item.sku}
                    </span>
                  )}
                </div>

                {subTotal > 0 && (
                  <p className="text-xs text-[var(--ink-muted)] mt-0.5 tabular-nums">
                    {item.baseQuantity} general + {subTotal} noted
                  </p>
                )}
              </div>

              {/* Mobile inline edit/delete controls */}
              <div className="flex sm:hidden items-center gap-0.5 shrink-0 -mr-1.5">
                <LiquidButton
                  variant="subtle"
                  size="icon"
                  onClick={() => {
                    setDraftName(item.name);
                    setDraftUnit(item.unit);
                    setEditingMeta(true);
                  }}
                  aria-label={`Edit ${item.name}`}
                  className="h-9 w-9"
                >
                  <Pencil aria-hidden="true" className="h-3.5 w-3.5" strokeWidth={1.75} />
                </LiquidButton>
                <LiquidButton
                  variant="subtle"
                  size="icon"
                  onClick={onDelete}
                  aria-label={`Remove ${item.name}`}
                  className="h-9 w-9 hover:text-rose-600 dark:hover:text-rose-400"
                >
                  <Trash2 aria-hidden="true" className="h-3.5 w-3.5" strokeWidth={1.75} />
                </LiquidButton>
              </div>
            </div>
          )}
        </div>

        {/* Right Controls: Add Sub + Stepper + Subtle Desktop Row Actions */}
        <div className="flex flex-wrap items-center justify-between sm:justify-end gap-2">
          <LiquidButton
            variant="glass"
            size="sm"
            onClick={onOpenAddSub}
            className="h-10 sm:h-8 px-3 text-[13px] sm:text-[12px]"
          >
            <PlusCircle aria-hidden="true" className="h-3.5 w-3.5 text-[var(--accent)]" strokeWidth={1.9} />
            Add Sub
          </LiquidButton>

          <QuantityStepper
            value={total}
            min={subTotal}
            onChange={onUpdateTotal}
            enableQuickAdjust
            ariaLabel={`${item.name} quantity`}
          />

          <div className="hidden sm:flex items-center gap-0.5 opacity-60 group-hover:opacity-100 focus-within:opacity-100 transition-opacity">
            <LiquidButton
              variant="subtle"
              size="icon"
              onClick={() => {
                setDraftName(item.name);
                setDraftUnit(item.unit);
                setEditingMeta(true);
              }}
              aria-label={`Edit ${item.name}`}
              className="h-7 w-7"
            >
              <Pencil aria-hidden="true" className="h-3.5 w-3.5" strokeWidth={1.75} />
            </LiquidButton>
            <LiquidButton
              variant="subtle"
              size="icon"
              onClick={onDelete}
              aria-label={`Remove ${item.name}`}
              className="h-7 w-7 hover:text-rose-600 dark:hover:text-rose-400"
            >
              <Trash2 aria-hidden="true" className="h-3.5 w-3.5" strokeWidth={1.75} />
            </LiquidButton>
          </div>
        </div>
      </div>

      {/* Sub-Entries Strip */}
      <AnimatePresence initial={false}>
        {item.subItems.length > 0 && (
          <motion.div
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: "auto" }}
            exit={{ opacity: 0, height: 0 }}
            transition={{ duration: 0.18, ease: [0.23, 1, 0.32, 1] }}
            className="overflow-hidden"
          >
            <div className="mt-2.5 pt-2.5 border-t border-[var(--hairline)] flex flex-wrap items-center gap-2">
              {item.subItems.map((sub) => (
                <div
                  key={sub.id}
                  className="inline-flex items-center gap-1.5 pl-2.5 pr-1 py-1 rounded-lg bg-[var(--surface-grouped)] dark:bg-white/[0.06] border border-[var(--hairline)] text-xs text-[var(--ink)]"
                >
                  <Tag aria-hidden="true" className="h-3 w-3 text-[var(--accent)] shrink-0" strokeWidth={1.8} />
                  <span className="font-medium max-w-[180px] truncate" title={sub.note}>
                    {sub.note}
                  </span>
                  <span className="font-mono font-semibold text-[var(--ink)] tabular-nums">
                    <AnimatedBlurNumber value={sub.quantity} />
                  </span>

                  <div className="inline-flex items-center gap-0.5 ml-1 pl-1 border-l border-[var(--hairline)]">
                    <button
                      type="button"
                      onClick={() =>
                        sub.quantity > 1
                          ? onUpdateSub(sub.id, { quantity: sub.quantity - 1 })
                          : onDeleteSub(sub.id)
                      }
                      aria-label={`Decrease ${sub.note}`}
                      className="h-7 w-7 sm:h-6 sm:w-6 inline-flex items-center justify-center rounded-md text-[var(--ink-secondary)] hover:bg-[var(--surface-hover)] hover:text-[var(--ink)] active:scale-90 transition-transform cursor-pointer"
                    >
                      <Minus aria-hidden="true" className="h-3 w-3" />
                    </button>
                    <button
                      type="button"
                      onClick={() => onUpdateSub(sub.id, { quantity: sub.quantity + 1 })}
                      aria-label={`Increase ${sub.note}`}
                      className="h-7 w-7 sm:h-6 sm:w-6 inline-flex items-center justify-center rounded-md text-[var(--ink-secondary)] hover:bg-[var(--surface-hover)] hover:text-[var(--ink)] active:scale-90 transition-transform cursor-pointer"
                    >
                      <Plus aria-hidden="true" className="h-3 w-3" />
                    </button>
                    <button
                      type="button"
                      onClick={() => onDeleteSub(sub.id)}
                      aria-label={`Remove note ${sub.note}`}
                      className="h-7 w-7 sm:h-6 sm:w-6 inline-flex items-center justify-center rounded-md text-[var(--ink-muted)] hover:text-rose-600 dark:hover:text-rose-400 hover:bg-rose-500/10 active:scale-90 transition-transform cursor-pointer"
                    >
                      <X aria-hidden="true" className="h-3 w-3" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </motion.div>
  );
}

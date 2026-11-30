"use client";

import React, { useEffect, useRef, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { ArrowRight, Tag, X } from "lucide-react";
import { type ProductItem, getItemTotal } from "@/lib/types";
import { LiquidButton } from "@/components/ui/LiquidButton";
import { QuantityStepper } from "@/components/ui/QuantityStepper";
import { AnimatedBlurNumber } from "@/components/ui/AnimatedBlurNumber";

interface AddSubModalProps {
  open: boolean;
  product: ProductItem | null;
  suggestedNotes: string[];
  onClose: () => void;
  onConfirm: (note: string, quantity: number) => void;
}

export function AddSubModal({
  open,
  product,
  suggestedNotes,
  onClose,
  onConfirm,
}: AddSubModalProps) {
  const [note, setNote] = useState("");
  const [quantity, setQuantity] = useState(1);
  const inputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    if (open) {
      setNote("");
      setQuantity(1);
      const timer = setTimeout(() => {
        if (window.matchMedia("(pointer: fine)").matches) {
          inputRef.current?.focus();
        }
      }, 100);
      return () => clearTimeout(timer);
    }
  }, [open]);

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [open, onClose]);

  const currentTotal = product ? getItemTotal(product) : 0;
  const projectedTotal = currentTotal + quantity;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = note.trim();
    if (!cleaned || quantity < 1) return;
    onConfirm(cleaned, quantity);
    onClose();
  };

  return (
    <AnimatePresence>
      {open && product && (
        <div
          className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-0 sm:p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="add-sub-title"
        >
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.16 }}
            onClick={onClose}
            className="fixed inset-0 bg-black/30 dark:bg-black/55 backdrop-blur-[4px]"
          />

          <motion.form
            onSubmit={handleSubmit}
            initial={{ opacity: 0, y: 20, scale: 0.97 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 14, scale: 0.97 }}
            transition={{ type: "spring", stiffness: 450, damping: 34, mass: 0.8 }}
            className="relative z-10 w-full sm:max-w-[400px] mac-sheet rounded-t-2xl sm:rounded-2xl p-5 pb-[calc(1.25rem+env(safe-area-inset-bottom,0px))] sm:pb-5"
          >
            <div className="mx-auto mb-3.5 h-1 w-9 rounded-full bg-black/15 dark:bg-white/20 sm:hidden" />

            <div className="flex items-start justify-between gap-3 mb-4">
              <div className="min-w-0">
                <h2
                  id="add-sub-title"
                  className="text-[16px] font-semibold tracking-[-0.02em] text-[var(--ink)]"
                >
                  Add Sub-Entry
                </h2>
                <p className="text-xs text-[var(--ink-muted)] truncate mt-0.5">
                  {product.name}
                </p>
              </div>
              <LiquidButton
                variant="subtle"
                size="icon"
                onClick={onClose}
                aria-label="Close modal"
                className="h-7 w-7 -mr-1 -mt-0.5"
              >
                <X aria-hidden="true" className="h-4 w-4" />
              </LiquidButton>
            </div>

            <div className="space-y-2 mb-4">
              <label
                htmlFor="sub-note-input"
                className="block text-xs font-medium text-[var(--ink-secondary)]"
              >
                Note
              </label>
              <div className="relative">
                <Tag
                  aria-hidden="true"
                  className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-[var(--ink-muted)]"
                />
                <input
                  ref={inputRef}
                  id="sub-note-input"
                  name="subNote"
                  type="text"
                  value={note}
                  onChange={(e) => setNote(e.target.value)}
                  placeholder="e.g. Upcountry, Damaged, Hold…"
                  enterKeyHint="done"
                  required
                  className="mac-input w-full h-10 pl-9 pr-3 rounded-lg text-base sm:text-[13px]"
                />
              </div>

              {suggestedNotes.length > 0 && (
                <div className="flex flex-wrap gap-1.5 pt-0.5">
                  {suggestedNotes.slice(0, 5).map((chip) => {
                    const selected = note.toLowerCase() === chip.toLowerCase();
                    return (
                      <button
                        key={chip}
                        type="button"
                        onClick={() => setNote(chip)}
                        className={`h-7 px-2.5 rounded-md text-xs font-medium transition-[background-color,border-color,color,transform] duration-150 cursor-pointer active:scale-[0.97] border ${
                          selected
                            ? "bg-[var(--accent-soft)] border-[var(--accent)]/40 text-[var(--accent)]"
                            : "bg-[var(--surface-subtle)] border-transparent text-[var(--ink-secondary)] hover:bg-[var(--surface-hover)] hover:text-[var(--ink)]"
                        }`}
                      >
                        {chip}
                      </button>
                    );
                  })}
                </div>
              )}
            </div>

            <div className="flex items-center justify-between gap-3 py-2.5 px-3 rounded-xl bg-[var(--surface-grouped)] dark:bg-white/[0.04] border border-[var(--hairline)] mb-4">
              <div>
                <div className="text-xs font-medium text-[var(--ink)]">Quantity</div>
                <div className="text-[11px] text-[var(--ink-muted)]">
                  Adds into main count
                </div>
              </div>
              <QuantityStepper
                value={quantity}
                min={1}
                onChange={setQuantity}
                ariaLabel="Sub-entry quantity"
              />
            </div>

            <div className="flex items-center justify-between text-xs px-0.5 mb-5 text-[var(--ink-muted)]">
              <span>Updated total</span>
              <span className="inline-flex items-center gap-1.5 font-mono font-semibold text-[var(--ink)]">
                <AnimatedBlurNumber value={currentTotal} />
                <ArrowRight aria-hidden="true" className="h-3 w-3 opacity-50" />
                <span className="text-[var(--accent)]">
                  <AnimatedBlurNumber value={projectedTotal} suffix={product.unit} />
                </span>
              </span>
            </div>

            <div className="flex items-center gap-2">
              <LiquidButton variant="glass" size="md" onClick={onClose} className="flex-1">
                Cancel
              </LiquidButton>
              <LiquidButton
                type="submit"
                variant="primary"
                size="md"
                disabled={!note.trim() || quantity < 1}
                className="flex-1"
              >
                Okay, Add +{quantity}
              </LiquidButton>
            </div>
          </motion.form>
        </div>
      )}
    </AnimatePresence>
  );
}

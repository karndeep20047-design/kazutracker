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
      // Slight delay so mobile keyboard / modal entrance stays smooth
      const timer = setTimeout(() => {
        if (window.matchMedia("(pointer: fine)").matches) {
          inputRef.current?.focus();
        }
      }, 120);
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
          {/* Scrim */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.2 }}
            onClick={onClose}
            className="fixed inset-0 bg-slate-950/35 dark:bg-black/60 backdrop-blur-[6px]"
          />

          {/* Compact Liquid Glass Modal / Mobile Bottom Sheet */}
          <motion.form
            onSubmit={handleSubmit}
            initial={{ opacity: 0, y: 28, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 20, scale: 0.96 }}
            transition={{ type: "spring", stiffness: 420, damping: 32, mass: 0.85 }}
            className="relative z-10 w-full sm:max-w-[420px] glass-panel rounded-t-[28px] sm:rounded-[26px] p-5 sm:p-6 pb-[calc(1.25rem+env(safe-area-inset-bottom,0px))] sm:pb-6"
          >
            {/* Mobile grab handle */}
            <div className="mx-auto mb-4 h-1 w-10 rounded-full bg-slate-900/15 dark:bg-white/20 sm:hidden" />

            <div className="flex items-start justify-between gap-3 mb-4">
              <div className="min-w-0">
                <h2
                  id="add-sub-title"
                  className="text-[17px] font-semibold tracking-[-0.02em] text-[var(--ink)]"
                >
                  Add Sub-Entry
                </h2>
                <p className="text-xs sm:text-[13px] text-[var(--ink-muted)] truncate mt-0.5">
                  For <span className="font-medium text-[var(--ink-secondary)]">{product.name}</span>
                </p>
              </div>
              <LiquidButton
                variant="subtle"
                size="icon"
                onClick={onClose}
                aria-label="Close modal"
                className="h-8 w-8 rounded-full -mr-1 -mt-1"
              >
                <X className="h-4 w-4" />
              </LiquidButton>
            </div>

            {/* Note Input */}
            <div className="space-y-2 mb-4">
              <label
                htmlFor="sub-note-input"
                className="block text-xs font-medium text-[var(--ink-secondary)]"
              >
                Note / Label
              </label>
              <div className="relative">
                <Tag className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-[var(--ink-muted)]" />
                <input
                  ref={inputRef}
                  id="sub-note-input"
                  type="text"
                  value={note}
                  onChange={(e) => setNote(e.target.value)}
                  placeholder="e.g. Upcountry, Damaged, Shelf B"
                  enterKeyHint="done"
                  required
                  className="w-full h-11 pl-10 pr-3.5 rounded-xl bg-white/80 dark:bg-slate-900/75 border border-[var(--hairline)] focus:border-[var(--accent)] text-base sm:text-sm text-[var(--ink)] placeholder:text-[var(--ink-muted)]/70 outline-none transition-colors"
                />
              </div>

              {/* Quick note suggestion chips */}
              {suggestedNotes.length > 0 && (
                <div className="flex flex-wrap gap-1.5 pt-1">
                  {suggestedNotes.slice(0, 5).map((chip) => (
                    <button
                      key={chip}
                      type="button"
                      onClick={() => setNote(chip)}
                      className={`px-2.5 py-1 rounded-full text-xs font-medium transition-all duration-150 cursor-pointer active:scale-[0.96] border ${
                        note.toLowerCase() === chip.toLowerCase()
                          ? "bg-[var(--accent)]/12 border-[var(--accent)]/40 text-[var(--accent)]"
                          : "bg-slate-900/[0.04] dark:bg-white/[0.06] border-transparent text-[var(--ink-secondary)] hover:bg-slate-900/[0.08] dark:hover:bg-white/[0.12]"
                      }`}
                    >
                      {chip}
                    </button>
                  ))}
                </div>
              )}
            </div>

            {/* Quantity Stepper */}
            <div className="flex items-center justify-between gap-3 py-3 px-3.5 rounded-2xl bg-slate-900/[0.03] dark:bg-white/[0.04] border border-[var(--hairline)] mb-4">
              <div>
                <div className="text-xs font-medium text-[var(--ink-secondary)]">
                  How many?
                </div>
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

            {/* Live impact preview */}
            <div className="flex items-center justify-between text-xs px-1 mb-5 text-[var(--ink-muted)]">
              <span>Main total preview</span>
              <span className="inline-flex items-center gap-1.5 font-mono font-semibold text-[var(--ink)]">
                <AnimatedBlurNumber value={currentTotal} />
                <ArrowRight className="h-3.5 w-3.5 opacity-55" />
                <span className="text-[var(--accent)]">
                  <AnimatedBlurNumber value={projectedTotal} suffix={product.unit} />
                </span>
              </span>
            </div>

            {/* Actions */}
            <div className="flex items-center gap-2.5">
              <LiquidButton
                variant="glass"
                size="md"
                onClick={onClose}
                className="flex-1"
              >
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

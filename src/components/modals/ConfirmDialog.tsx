"use client";

import React, { useEffect } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { AlertTriangle } from "lucide-react";
import { LiquidButton } from "@/components/ui/LiquidButton";

export interface ConfirmDialogProps {
  open: boolean;
  title: string;
  description: string;
  confirmLabel?: string;
  cancelLabel?: string;
  onCancel: () => void;
  onConfirm: () => void;
}

export function ConfirmDialog({
  open,
  title,
  description,
  confirmLabel = "Delete",
  cancelLabel = "Cancel",
  onCancel,
  onConfirm,
}: ConfirmDialogProps) {
  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") onCancel();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [open, onCancel]);

  return (
    <AnimatePresence>
      {open && (
        <div
          className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-0 sm:p-4"
          role="alertdialog"
          aria-modal="true"
          aria-labelledby="confirm-dialog-title"
          aria-describedby="confirm-dialog-desc"
        >
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.16 }}
            onClick={onCancel}
            className="fixed inset-0 bg-black/32 dark:bg-black/60 backdrop-blur-[4px]"
          />

          <motion.div
            initial={{ opacity: 0, y: 18, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 12, scale: 0.96 }}
            transition={{ type: "spring", stiffness: 460, damping: 34, mass: 0.8 }}
            className="relative z-10 w-full sm:max-w-[360px] mac-sheet rounded-t-2xl sm:rounded-2xl p-5 pb-[calc(1.25rem+env(safe-area-inset-bottom,0px))] sm:pb-5 text-center"
          >
            <div className="mx-auto mb-3.5 h-1 w-9 rounded-full bg-black/15 dark:bg-white/20 sm:hidden" />

            <div className="mx-auto mb-3 h-10 w-10 rounded-full bg-rose-500/12 text-rose-600 dark:text-rose-400 flex items-center justify-center">
              <AlertTriangle aria-hidden="true" className="h-5 w-5" strokeWidth={1.9} />
            </div>

            <h2
              id="confirm-dialog-title"
              className="text-[16px] font-semibold tracking-[-0.02em] text-[var(--ink)]"
            >
              {title}
            </h2>
            <p
              id="confirm-dialog-desc"
              className="text-[13px] text-[var(--ink-muted)] mt-1.5 leading-relaxed"
            >
              {description}
            </p>

            <div className="flex items-center gap-2 mt-5">
              <LiquidButton
                variant="glass"
                size="md"
                onClick={onCancel}
                className="flex-1"
              >
                {cancelLabel}
              </LiquidButton>
              <LiquidButton
                variant="danger"
                size="md"
                onClick={() => {
                  onConfirm();
                  onCancel();
                }}
                className="flex-1 font-semibold"
              >
                {confirmLabel}
              </LiquidButton>
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}

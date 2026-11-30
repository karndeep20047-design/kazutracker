"use client";

import React, { useEffect, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { ArrowDownLeft, ArrowLeftRight, ArrowUpRight, Clock, X } from "lucide-react";
import type { TransferType } from "@/lib/types";
import { LiquidButton } from "@/components/ui/LiquidButton";
import { LiquidSegmentedControl } from "@/components/ui/LiquidSegmentedControl";
import { formatDateTime } from "@/lib/utils";

interface NewSessionModalProps {
  open: boolean;
  defaultType: TransferType;
  onClose: () => void;
  onCreate: (payload: {
    type: TransferType;
    title?: string;
    reference?: string;
  }) => void;
}

export function NewSessionModal({
  open,
  defaultType,
  onClose,
  onCreate,
}: NewSessionModalProps) {
  const [type, setType] = useState<TransferType>(defaultType);
  const [title, setTitle] = useState("");
  const [reference, setReference] = useState("");
  const [liveTime, setLiveTime] = useState(() => new Date().toISOString());

  useEffect(() => {
    if (!open) return;
    setType(defaultType);
    setTitle("");
    setReference("");
    setLiveTime(new Date().toISOString());
    const id = setInterval(() => setLiveTime(new Date().toISOString()), 1000);
    return () => clearInterval(id);
  }, [open, defaultType]);

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [open, onClose]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onCreate({ type, title, reference });
    onClose();
  };

  return (
    <AnimatePresence>
      {open && (
        <div
          className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-0 sm:p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="new-session-title"
        >
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.2 }}
            onClick={onClose}
            className="fixed inset-0 bg-slate-950/35 dark:bg-black/60 backdrop-blur-[6px]"
          />

          <motion.form
            onSubmit={handleSubmit}
            initial={{ opacity: 0, y: 28, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 20, scale: 0.96 }}
            transition={{ type: "spring", stiffness: 420, damping: 32, mass: 0.85 }}
            className="relative z-10 w-full sm:max-w-[440px] glass-panel rounded-t-[28px] sm:rounded-[26px] p-5 sm:p-6 pb-[calc(1.25rem+env(safe-area-inset-bottom,0px))] sm:pb-6"
          >
            <div className="mx-auto mb-4 h-1 w-10 rounded-full bg-slate-900/15 dark:bg-white/20 sm:hidden" />

            <div className="flex items-start justify-between gap-3 mb-4">
              <div>
                <h2
                  id="new-session-title"
                  className="text-[17px] font-semibold tracking-[-0.02em] text-[var(--ink)]"
                >
                  New Transfer Database
                </h2>
                <p className="text-xs text-[var(--ink-muted)] mt-0.5">
                  Date & time are stamped automatically on creation.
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

            <div className="space-y-4">
              {/* Transfer Type */}
              <div>
                <label className="block text-xs font-medium text-[var(--ink-secondary)] mb-1.5">
                  Transfer Type
                </label>
                <LiquidSegmentedControl
                  layoutId="new-session-type"
                  fullWidth
                  value={type}
                  onChange={setType}
                  options={[
                    {
                      value: "stock_in",
                      label: "Stock In",
                      icon: <ArrowDownLeft className="h-3.5 w-3.5 text-emerald-500" />,
                    },
                    {
                      value: "stock_out",
                      label: "Stock Out",
                      icon: <ArrowUpRight className="h-3.5 w-3.5 text-amber-500" />,
                    },
                    {
                      value: "transfer",
                      label: "Transfer",
                      icon: <ArrowLeftRight className="h-3.5 w-3.5 text-sky-500" />,
                    },
                  ]}
                />
              </div>

              {/* Automatic Timestamp preview */}
              <div className="flex items-center justify-between px-3.5 py-2.5 rounded-xl bg-slate-900/[0.03] dark:bg-white/[0.04] border border-[var(--hairline)]">
                <span className="inline-flex items-center gap-2 text-xs text-[var(--ink-secondary)]">
                  <Clock className="h-3.5 w-3.5 text-[var(--accent)]" />
                  Auto timestamp
                </span>
                <span className="font-mono text-xs font-medium tabular-nums text-[var(--ink)]">
                  {formatDateTime(liveTime)}
                </span>
              </div>

              {/* Optional Title */}
              <div>
                <label
                  htmlFor="new-session-name"
                  className="block text-xs font-medium text-[var(--ink-secondary)] mb-1.5"
                >
                  Session Label <span className="text-[var(--ink-muted)] font-normal">(optional)</span>
                </label>
                <input
                  id="new-session-name"
                  type="text"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="Leave blank to auto-name with date & time"
                  className="w-full h-11 px-3.5 rounded-xl bg-white/80 dark:bg-slate-900/75 border border-[var(--hairline)] focus:border-[var(--accent)] text-base sm:text-sm text-[var(--ink)] placeholder:text-[var(--ink-muted)]/70 outline-none transition-colors"
                />
              </div>

              {/* Optional Reference */}
              <div>
                <label
                  htmlFor="new-session-ref"
                  className="block text-xs font-medium text-[var(--ink-secondary)] mb-1.5"
                >
                  Reference / Supplier / Dock{" "}
                  <span className="text-[var(--ink-muted)] font-normal">(optional)</span>
                </label>
                <input
                  id="new-session-ref"
                  type="text"
                  value={reference}
                  onChange={(e) => setReference(e.target.value)}
                  placeholder="e.g. Container #4, Dock B, Supplier Ref"
                  className="w-full h-11 px-3.5 rounded-xl bg-white/80 dark:bg-slate-900/75 border border-[var(--hairline)] focus:border-[var(--accent)] text-base sm:text-sm text-[var(--ink)] placeholder:text-[var(--ink-muted)]/70 outline-none transition-colors"
                />
              </div>
            </div>

            <div className="flex items-center gap-2.5 mt-6">
              <LiquidButton variant="glass" size="md" onClick={onClose} className="flex-1">
                Cancel
              </LiquidButton>
              <LiquidButton type="submit" variant="primary" size="md" className="flex-1">
                Create & Start Counting
              </LiquidButton>
            </div>
          </motion.form>
        </div>
      )}
    </AnimatePresence>
  );
}

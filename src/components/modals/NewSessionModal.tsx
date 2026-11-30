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
            className="relative z-10 w-full sm:max-w-[420px] mac-sheet rounded-t-2xl sm:rounded-2xl p-5 pb-[calc(1.25rem+env(safe-area-inset-bottom,0px))] sm:pb-5"
          >
            <div className="mx-auto mb-3.5 h-1 w-9 rounded-full bg-black/15 dark:bg-white/20 sm:hidden" />

            <div className="flex items-start justify-between gap-3 mb-4">
              <div>
                <h2
                  id="new-session-title"
                  className="text-[16px] font-semibold tracking-[-0.02em] text-[var(--ink)]"
                >
                  New Transfer
                </h2>
                <p className="text-xs text-[var(--ink-muted)] mt-0.5">
                  Date and time are stamped automatically.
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

            <div className="space-y-3.5">
              <div>
                <label className="block text-xs font-medium text-[var(--ink-secondary)] mb-1.5">
                  Type
                </label>
                <LiquidSegmentedControl
                  layoutId="new-session-type"
                  ariaLabel="Transfer type"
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
                      icon: <ArrowLeftRight className="h-3.5 w-3.5 text-[var(--accent)]" />,
                    },
                  ]}
                />
              </div>

              <div className="flex items-center justify-between px-3 py-2 rounded-lg bg-[var(--surface-grouped)] dark:bg-white/[0.04] border border-[var(--hairline)]">
                <span className="inline-flex items-center gap-1.5 text-xs text-[var(--ink-secondary)]">
                  <Clock aria-hidden="true" className="h-3.5 w-3.5 text-[var(--accent)]" />
                  Timestamp
                </span>
                <span className="font-mono text-xs font-medium tabular-nums text-[var(--ink)]">
                  {formatDateTime(liveTime)}
                </span>
              </div>

              <div>
                <label
                  htmlFor="new-session-name"
                  className="block text-xs font-medium text-[var(--ink-secondary)] mb-1"
                >
                  Title <span className="text-[var(--ink-muted)] font-normal">(optional)</span>
                </label>
                <input
                  id="new-session-name"
                  name="sessionTitle"
                  type="text"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="Leave blank to auto-name with date & time…"
                  className="mac-input w-full h-10 px-3 rounded-lg text-base sm:text-[13px]"
                />
              </div>

              <div>
                <label
                  htmlFor="new-session-ref"
                  className="block text-xs font-medium text-[var(--ink-secondary)] mb-1"
                >
                  Reference{" "}
                  <span className="text-[var(--ink-muted)] font-normal">(optional)</span>
                </label>
                <input
                  id="new-session-ref"
                  name="sessionReference"
                  type="text"
                  value={reference}
                  onChange={(e) => setReference(e.target.value)}
                  placeholder="e.g. Dock B, Container #4…"
                  className="mac-input w-full h-10 px-3 rounded-lg text-base sm:text-[13px]"
                />
              </div>
            </div>

            <div className="flex items-center gap-2 mt-5">
              <LiquidButton variant="glass" size="md" onClick={onClose} className="flex-1">
                Cancel
              </LiquidButton>
              <LiquidButton type="submit" variant="primary" size="md" className="flex-1">
                Create Transfer
              </LiquidButton>
            </div>
          </motion.form>
        </div>
      )}
    </AnimatePresence>
  );
}

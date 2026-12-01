"use client";

import React, { useEffect, useId, useRef, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { Check, ChevronsUpDown } from "lucide-react";
import { cn } from "@/lib/utils";

export interface MacSelectOption {
  value: string;
  label: string;
}

interface MacSelectProps {
  id?: string;
  value: string;
  options: Array<string | MacSelectOption>;
  onChange: (value: string) => void;
  ariaLabel?: string;
  size?: "sm" | "md";
  align?: "left" | "right";
  className?: string;
}

export function MacSelect({
  id,
  value,
  options,
  onChange,
  ariaLabel,
  size = "md",
  align = "left",
  className,
}: MacSelectProps) {
  const [open, setOpen] = useState(false);
  const [openUpward, setOpenUpward] = useState(false);
  const [highlightedIndex, setHighlightedIndex] = useState(0);

  const rootRef = useRef<HTMLDivElement | null>(null);
  const triggerRef = useRef<HTMLButtonElement | null>(null);
  const listboxId = useId();

  const normalized: MacSelectOption[] = options.map((opt) =>
    typeof opt === "string" ? { value: opt, label: opt } : opt
  );

  const selectedIndex = Math.max(
    0,
    normalized.findIndex((o) => o.value === value)
  );
  const selectedOption = normalized[selectedIndex] ?? normalized[0];

  useEffect(() => {
    if (!open) return;
    setHighlightedIndex(selectedIndex);

    // Flip menu upward if close to bottom of viewport
    if (triggerRef.current) {
      const rect = triggerRef.current.getBoundingClientRect();
      const estimatedHeight = Math.min(260, normalized.length * 34 + 16);
      const spaceBelow = window.innerHeight - rect.bottom;
      setOpenUpward(spaceBelow < estimatedHeight + 16 && rect.top > estimatedHeight);
    }

    const onPointerDown = (e: PointerEvent) => {
      if (rootRef.current && !rootRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setOpen(false);
        triggerRef.current?.focus();
      } else if (e.key === "ArrowDown") {
        e.preventDefault();
        setHighlightedIndex((i) => (i + 1) % normalized.length);
      } else if (e.key === "ArrowUp") {
        e.preventDefault();
        setHighlightedIndex((i) => (i - 1 + normalized.length) % normalized.length);
      } else if (e.key === "Home") {
        e.preventDefault();
        setHighlightedIndex(0);
      } else if (e.key === "End") {
        e.preventDefault();
        setHighlightedIndex(normalized.length - 1);
      } else if (e.key === "Enter" || e.key === " ") {
        e.preventDefault();
        const picked = normalized[highlightedIndex];
        if (picked) onChange(picked.value);
        setOpen(false);
        triggerRef.current?.focus();
      }
    };

    document.addEventListener("pointerdown", onPointerDown);
    window.addEventListener("keydown", onKeyDown);
    return () => {
      document.removeEventListener("pointerdown", onPointerDown);
      window.removeEventListener("keydown", onKeyDown);
    };
  }, [open, selectedIndex, highlightedIndex, normalized, onChange]);

  const isSmall = size === "sm";

  return (
    <div ref={rootRef} className={cn("relative inline-block", className)}>
      <button
        ref={triggerRef}
        id={id}
        type="button"
        role="combobox"
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-controls={listboxId}
        aria-label={ariaLabel}
        onClick={() => setOpen((prev) => !prev)}
        onKeyDown={(e) => {
          if (!open && (e.key === "ArrowDown" || e.key === "ArrowUp")) {
            e.preventDefault();
            setOpen(true);
          }
        }}
        className={cn(
          "liquid-glass inline-flex items-center justify-between gap-2 rounded-lg font-medium text-[var(--ink)] cursor-pointer select-none focus-visible:outline-none focus-visible:ring-[3px] focus-visible:ring-[var(--accent-soft)] focus-visible:border-[var(--accent)]",
          isSmall
            ? "h-10 sm:h-8 pl-3 pr-2 text-sm sm:text-xs min-w-[92px]"
            : "h-11 sm:h-9 pl-3 pr-2 text-sm sm:text-[13px] min-w-[96px]"
        )}
      >
        <span className="truncate">{selectedOption?.label ?? value}</span>
        <span
          aria-hidden="true"
          className="inline-flex items-center justify-center h-5 w-5 rounded-[5px] bg-[var(--accent)]/12 text-[var(--accent)] shrink-0"
        >
          <ChevronsUpDown className="h-3 w-3" strokeWidth={2.2} />
        </span>
      </button>

      <AnimatePresence>
        {open && (
          <motion.ul
            id={listboxId}
            role="listbox"
            aria-label={ariaLabel}
            initial={{ opacity: 0, y: openUpward ? 4 : -4, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: openUpward ? 4 : -4, scale: 0.96 }}
            transition={{ duration: 0.14, ease: [0.23, 1, 0.32, 1] }}
            style={{
              transformOrigin: `${openUpward ? "bottom" : "top"} ${align}`,
            }}
            className={cn(
              "mac-sheet absolute z-50 min-w-[144px] max-h-[260px] overflow-y-auto overscroll-contain rounded-xl p-1",
              openUpward ? "bottom-[calc(100%+6px)]" : "top-[calc(100%+6px)]",
              align === "right" ? "right-0" : "left-0"
            )}
          >
            {normalized.map((opt, idx) => {
              const isSelected = opt.value === value;
              const isHighlighted = idx === highlightedIndex;

              return (
                <li
                  key={opt.value}
                  role="option"
                  aria-selected={isSelected}
                  onMouseEnter={() => setHighlightedIndex(idx)}
                  onClick={() => {
                    onChange(opt.value);
                    setOpen(false);
                    triggerRef.current?.focus();
                  }}
                  className={cn(
                    "flex items-center gap-2 px-2.5 py-2 sm:py-1.5 rounded-[7px] text-sm sm:text-[13px] font-medium cursor-pointer select-none transition-colors duration-100",
                    isHighlighted
                      ? "bg-[var(--accent)] text-white"
                      : "text-[var(--ink)] hover:bg-[var(--accent)] hover:text-white"
                  )}
                >
                  <span className="w-3.5 shrink-0 inline-flex items-center justify-center">
                    {isSelected && (
                      <Check aria-hidden="true" className="h-3.5 w-3.5" strokeWidth={2.5} />
                    )}
                  </span>
                  <span className="truncate">{opt.label}</span>
                </li>
              );
            })}
          </motion.ul>
        )}
      </AnimatePresence>
    </div>
  );
}

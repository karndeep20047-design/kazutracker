"use client";

import React, { useEffect, useRef, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { ArrowRight, Diff, Minus, Plus } from "lucide-react";
import { AnimatedBlurNumber } from "./AnimatedBlurNumber";
import { LiquidButton } from "./LiquidButton";
import { cn } from "@/lib/utils";

const QUICK_ADD_PRESETS = [4, 10, 20, 50];
const QUICK_SUB_PRESETS = [4, 10, 20];

interface QuantityStepperProps {
  value: number;
  min?: number;
  onChange: (nextValue: number) => void;
  size?: "sm" | "md";
  ariaLabel?: string;
  enableQuickAdjust?: boolean;
  className?: string;
}

export function QuantityStepper({
  value,
  min = 0,
  onChange,
  size = "md",
  ariaLabel = "Quantity",
  enableQuickAdjust = false,
  className,
}: QuantityStepperProps) {
  const [isEditing, setIsEditing] = useState(false);
  const [draft, setDraft] = useState(String(value));
  const [quickOpen, setQuickOpen] = useState(false);
  const [deltaDraft, setDeltaDraft] = useState("");

  const containerRef = useRef<HTMLDivElement | null>(null);
  const inputRef = useRef<HTMLInputElement | null>(null);
  const deltaInputRef = useRef<HTMLInputElement | null>(null);
  const valueRef = useRef(value);
  const holdTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const holdIntervalRef = useRef<ReturnType<typeof setInterval> | null>(null);

  useEffect(() => {
    valueRef.current = value;
    if (!isEditing) {
      setDraft(String(value));
    }
  }, [value, isEditing]);

  useEffect(() => {
    if (isEditing && inputRef.current) {
      inputRef.current.focus();
      inputRef.current.select();
    }
  }, [isEditing]);

  useEffect(() => {
    if (!quickOpen) return;
    setDeltaDraft("");
    const focusTimer = setTimeout(() => {
      if (window.matchMedia("(pointer: fine)").matches) {
        deltaInputRef.current?.focus();
      }
    }, 60);

    const handlePointerDown = (e: PointerEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setQuickOpen(false);
      }
    };
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") setQuickOpen(false);
    };

    document.addEventListener("pointerdown", handlePointerDown);
    window.addEventListener("keydown", handleKeyDown);
    return () => {
      clearTimeout(focusTimer);
      document.removeEventListener("pointerdown", handlePointerDown);
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [quickOpen]);

  const stopHold = () => {
    if (holdTimeoutRef.current) {
      clearTimeout(holdTimeoutRef.current);
      holdTimeoutRef.current = null;
    }
    if (holdIntervalRef.current) {
      clearInterval(holdIntervalRef.current);
      holdIntervalRef.current = null;
    }
  };

  useEffect(() => () => stopHold(), []);

  const step = (delta: number) => {
    const next = Math.max(min, valueRef.current + delta);
    if (next !== valueRef.current) {
      valueRef.current = next;
      onChange(next);
    }
  };

  const startHold = (delta: number) => {
    stopHold();
    holdTimeoutRef.current = setTimeout(() => {
      holdIntervalRef.current = setInterval(() => {
        step(delta);
      }, 75);
    }, 360);
  };

  // Supports direct numbers ("42") AND relative math ("+20", "-4") when typing into the counter
  const commitDraft = () => {
    const trimmed = draft.trim();
    if (/^[+-]\d+$/.test(trimmed)) {
      const delta = parseInt(trimmed, 10);
      if (!Number.isNaN(delta)) {
        onChange(Math.max(min, valueRef.current + delta));
      }
    } else {
      const parsed = parseInt(trimmed.replace(/[^0-9]/g, ""), 10);
      if (!Number.isNaN(parsed)) {
        onChange(Math.max(min, parsed));
      } else {
        setDraft(String(value));
      }
    }
    setIsEditing(false);
  };

  const parsedDelta = parseInt(deltaDraft.replace(/[^0-9]/g, ""), 10);
  const validDelta = !Number.isNaN(parsedDelta) && parsedDelta > 0 ? parsedDelta : 0;

  const applyCustomDelta = (sign: 1 | -1) => {
    if (validDelta <= 0) return;
    step(sign * validDelta);
    setDeltaDraft("");
    deltaInputRef.current?.focus();
  };

  const isSmall = size === "sm";

  return (
    <div ref={containerRef} className={cn("relative inline-flex items-center", className)}>
      <div className="inline-flex items-center gap-0.5 rounded-[10px] p-[3px] liquid-track focus-within:ring-2 focus-within:ring-[var(--accent)]/30">
        <LiquidButton
          variant="glass"
          size="icon"
          disabled={value <= min}
          title={
            value <= min && min > 0
              ? `Minimum is ${min} (from sub-notes)`
              : `Decrease ${ariaLabel}`
          }
          aria-label={`Decrease ${ariaLabel}`}
          onClick={() => step(-1)}
          onPointerDown={() => {
            if (value > min) startHold(-1);
          }}
          onPointerUp={stopHold}
          onPointerLeave={stopHold}
          onPointerCancel={stopHold}
          className={cn(
            "rounded-[7px] shrink-0",
            isSmall ? "h-9 w-9 sm:h-7 sm:w-7" : "h-9 w-9 sm:h-8 sm:w-8"
          )}
        >
          <Minus aria-hidden="true" className="h-3.5 w-3.5" strokeWidth={2} />
        </LiquidButton>

        <div
          className={cn(
            "relative flex items-center justify-center",
            isSmall ? "min-w-[46px] h-9 sm:h-7" : "min-w-[52px] sm:min-w-[58px] h-9 sm:h-8"
          )}
        >
          {isEditing ? (
            <input
              ref={inputRef}
              type="text"
              inputMode="text"
              enterKeyHint="done"
              aria-label={`${ariaLabel}. Type a number, or +20 / -4 to adjust.`}
              value={draft}
              onChange={(e) => {
                // Allow optional leading + or - followed by digits
                const cleaned = e.target.value.replace(/(?!^[+-])[^0-9]/g, "");
                setDraft(cleaned);
                if (/^\d+$/.test(cleaned)) {
                  const parsed = parseInt(cleaned, 10);
                  if (!Number.isNaN(parsed)) {
                    onChange(Math.max(min, parsed));
                  }
                }
              }}
              onBlur={commitDraft}
              onKeyDown={(e) => {
                if (e.key === "Enter" || e.key === "Escape") {
                  commitDraft();
                }
              }}
              className="w-full h-full rounded-[7px] bg-[var(--surface-elevated)] text-center font-semibold font-mono tabular-nums text-[var(--ink)] border border-[var(--accent)] focus-visible:outline-none px-1 text-base sm:text-[13px]"
            />
          ) : (
            <button
              type="button"
              onClick={() => {
                setDraft(String(value));
                setIsEditing(true);
              }}
              title="Click to type a number (or +20 / -4)"
              aria-label={`${ariaLabel}: ${value}. Click to type a number or +20 / -4.`}
              className={cn(
                "w-full h-full px-1.5 rounded-[7px] flex items-center justify-center font-semibold font-mono text-[var(--ink)] transition-colors duration-150 cursor-text hover:bg-[var(--surface-hover)]",
                isSmall ? "text-[13px]" : "text-[15px]"
              )}
            >
              <AnimatedBlurNumber value={value} />
            </button>
          )}
        </div>

        <LiquidButton
          variant="glass"
          size="icon"
          aria-label={`Increase ${ariaLabel}`}
          onClick={() => step(1)}
          onPointerDown={() => startHold(1)}
          onPointerUp={stopHold}
          onPointerLeave={stopHold}
          onPointerCancel={stopHold}
          className={cn(
            "rounded-[7px] shrink-0",
            isSmall ? "h-9 w-9 sm:h-7 sm:w-7" : "h-9 w-9 sm:h-8 sm:w-8"
          )}
        >
          <Plus aria-hidden="true" className="h-3.5 w-3.5" strokeWidth={2} />
        </LiquidButton>

        {enableQuickAdjust && (
          <LiquidButton
            variant={quickOpen ? "primary" : "glass"}
            size="icon"
            aria-label={`Quick add or subtract batch for ${ariaLabel}`}
            aria-expanded={quickOpen}
            title="Quick add / subtract (e.g. +20 or -4)"
            onClick={() => setQuickOpen((prev) => !prev)}
            className={cn(
              "rounded-[7px] shrink-0 ml-0.5",
              isSmall ? "h-9 w-9 sm:h-7 sm:w-7" : "h-9 w-9 sm:h-8 sm:w-8"
            )}
          >
            <Diff aria-hidden="true" className="h-3.5 w-3.5" strokeWidth={2} />
          </LiquidButton>
        )}
      </div>

      {/* Origin-Aware macOS Liquid Glass Quick Add / Subtract Popover */}
      <AnimatePresence>
        {enableQuickAdjust && quickOpen && (
          <motion.div
            initial={{ opacity: 0, y: -4, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -4, scale: 0.96 }}
            transition={{ duration: 0.16, ease: [0.23, 1, 0.32, 1] }}
            style={{ transformOrigin: "top right" }}
            role="dialog"
            aria-label={`Batch add or subtract for ${ariaLabel}`}
            className="mac-sheet absolute right-0 top-[calc(100%+8px)] z-40 w-[264px] max-w-[calc(100vw-2rem)] rounded-2xl p-3 space-y-2.5"
          >
            <div className="flex items-center justify-between text-[11px] font-medium text-[var(--ink-muted)] px-0.5">
              <span>Quick Add / Subtract</span>
              <span className="font-mono text-[var(--ink-secondary)] tabular-nums">
                Now {value}
              </span>
            </div>

            {/* Custom Batch Input + Minus / Plus Buttons */}
            <form
              onSubmit={(e) => {
                e.preventDefault();
                applyCustomDelta(1);
              }}
              className="flex items-center gap-1.5"
            >
              <input
                ref={deltaInputRef}
                type="text"
                inputMode="numeric"
                pattern="[0-9]*"
                enterKeyHint="done"
                aria-label="Custom amount to add or subtract"
                value={deltaDraft}
                onChange={(e) => setDeltaDraft(e.target.value.replace(/[^0-9]/g, ""))}
                placeholder="Amount (e.g. 20)…"
                className="mac-input flex-1 min-w-0 h-10 sm:h-9 px-2.5 rounded-lg text-base sm:text-[13px] font-mono tabular-nums"
              />
              <LiquidButton
                variant="glass"
                size="icon"
                disabled={validDelta <= 0 || value <= min}
                onClick={() => applyCustomDelta(-1)}
                aria-label={`Subtract ${validDelta || "amount"}`}
                title="Subtract amount"
                className="h-10 w-10 sm:h-9 sm:w-9 shrink-0"
              >
                <Minus aria-hidden="true" className="h-3.5 w-3.5" strokeWidth={2.2} />
              </LiquidButton>
              <LiquidButton
                type="submit"
                variant="primary"
                size="icon"
                disabled={validDelta <= 0}
                aria-label={`Add ${validDelta || "amount"}`}
                title="Add amount (Enter)"
                className="h-10 w-10 sm:h-9 sm:w-9 shrink-0"
              >
                <Plus aria-hidden="true" className="h-3.5 w-3.5" strokeWidth={2.2} />
              </LiquidButton>
            </form>

            {/* Live Preview when user types a custom amount */}
            {validDelta > 0 && (
              <div className="flex items-center justify-between text-[11px] px-1 text-[var(--ink-muted)] font-mono tabular-nums">
                <span>
                  −{validDelta} <ArrowRight aria-hidden="true" className="inline h-2.5 w-2.5 opacity-60" />{" "}
                  <strong className="text-[var(--ink)]">{Math.max(min, value - validDelta)}</strong>
                </span>
                <span>
                  +{validDelta} <ArrowRight aria-hidden="true" className="inline h-2.5 w-2.5 opacity-60" />{" "}
                  <strong className="text-[var(--accent)]">{value + validDelta}</strong>
                </span>
              </div>
            )}

            {/* One-tap Batch Preset Chips */}
            <div className="pt-1.5 border-t border-[var(--hairline)] space-y-1.5">
              <div className="grid grid-cols-4 gap-1.5 sm:gap-1">
                {QUICK_ADD_PRESETS.map((amt) => (
                  <LiquidButton
                    key={`add-${amt}`}
                    variant="glass"
                    size="xs"
                    onClick={() => step(amt)}
                    className="h-10 sm:h-8 px-0 font-mono text-xs text-[var(--accent)] font-semibold"
                  >
                    +{amt}
                  </LiquidButton>
                ))}
              </div>
              <div className="grid grid-cols-3 gap-1.5 sm:gap-1">
                {QUICK_SUB_PRESETS.map((amt) => (
                  <LiquidButton
                    key={`sub-${amt}`}
                    variant="subtle"
                    size="xs"
                    disabled={value <= min}
                    onClick={() => step(-amt)}
                    className="h-9 sm:h-7 px-0 font-mono text-xs text-[var(--ink-secondary)]"
                  >
                    −{amt}
                  </LiquidButton>
                ))}
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

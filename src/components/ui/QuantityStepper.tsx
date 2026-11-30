"use client";

import React, { useEffect, useRef, useState } from "react";
import { Minus, Plus } from "lucide-react";
import { AnimatedBlurNumber } from "./AnimatedBlurNumber";
import { LiquidButton } from "./LiquidButton";
import { cn } from "@/lib/utils";

interface QuantityStepperProps {
  value: number;
  min?: number;
  onChange: (nextValue: number) => void;
  size?: "sm" | "md";
  ariaLabel?: string;
  className?: string;
}

/**
 * Tactile Liquid Glass counter with:
 * - Instant + / - buttons (supports tap & press-and-hold rapid counting)
 * - Live AnimatedBlurNumber display
 * - Click/tap directly on the number to type any exact quantity
 */
export function QuantityStepper({
  value,
  min = 0,
  onChange,
  size = "md",
  ariaLabel = "Quantity",
  className,
}: QuantityStepperProps) {
  const [isEditing, setIsEditing] = useState(false);
  const [draft, setDraft] = useState(String(value));
  const inputRef = useRef<HTMLInputElement | null>(null);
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

  const commitDraft = () => {
    const parsed = parseInt(draft.replace(/[^0-9]/g, ""), 10);
    if (!Number.isNaN(parsed)) {
      onChange(Math.max(min, parsed));
    } else {
      setDraft(String(value));
    }
    setIsEditing(false);
  };

  const isSmall = size === "sm";

  return (
    <div
      className={cn(
        "inline-flex items-center gap-1 rounded-2xl p-1 liquid-track",
        className
      )}
    >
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
          "rounded-xl shrink-0",
          isSmall ? "h-8 w-8" : "h-9 w-9"
        )}
      >
        <Minus className={cn(isSmall ? "h-3.5 w-3.5" : "h-4 w-4")} strokeWidth={2.25} />
      </LiquidButton>

      <div
        className={cn(
          "relative flex items-center justify-center",
          isSmall ? "min-w-[54px] h-8" : "min-w-[66px] h-9"
        )}
      >
        {isEditing ? (
          <input
            ref={inputRef}
            type="text"
            inputMode="numeric"
            pattern="[0-9]*"
            enterKeyHint="done"
            aria-label={ariaLabel}
            value={draft}
            onChange={(e) => {
              const cleaned = e.target.value.replace(/[^0-9]/g, "");
              setDraft(cleaned);
              if (cleaned !== "") {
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
            className={cn(
              "w-full h-full rounded-xl bg-white/90 dark:bg-slate-900/90 text-center font-semibold font-mono tabular-nums text-[var(--ink)] border border-[var(--accent)]/50 outline-none px-1.5",
              isSmall ? "text-base sm:text-sm" : "text-base sm:text-[15px]"
            )}
          />
        ) : (
          <button
            type="button"
            onClick={() => {
              setDraft(String(value));
              setIsEditing(true);
            }}
            title="Click to type quantity"
            aria-label={`${ariaLabel}: ${value}. Click to type a number.`}
            className={cn(
              "w-full h-full px-2 rounded-xl flex items-center justify-center font-semibold font-mono text-[var(--ink)] transition-colors duration-150 cursor-text hover:bg-white/60 dark:hover:bg-white/10",
              isSmall ? "text-sm" : "text-[16px]"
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
          "rounded-xl shrink-0",
          isSmall ? "h-8 w-8" : "h-9 w-9"
        )}
      >
        <Plus className={cn(isSmall ? "h-3.5 w-3.5" : "h-4 w-4")} strokeWidth={2.25} />
      </LiquidButton>
    </div>
  );
}

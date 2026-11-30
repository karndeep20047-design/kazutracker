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
        "inline-flex items-center gap-0.5 rounded-[10px] p-[3px] liquid-track focus-within:ring-2 focus-within:ring-[var(--accent)]/30",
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
          "rounded-[7px] shrink-0",
          isSmall ? "h-8 w-8 sm:h-7 sm:w-7" : "h-9 w-9 sm:h-8 sm:w-8"
        )}
      >
        <Minus aria-hidden="true" className="h-3.5 w-3.5" strokeWidth={2} />
      </LiquidButton>

      <div
        className={cn(
          "relative flex items-center justify-center",
          isSmall ? "min-w-[48px] h-8 sm:h-7" : "min-w-[58px] h-9 sm:h-8"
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
            className="w-full h-full rounded-[7px] bg-[var(--surface-elevated)] text-center font-semibold font-mono tabular-nums text-[var(--ink)] border border-[var(--accent)] focus-visible:outline-none px-1 text-base sm:text-[13px]"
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
          isSmall ? "h-8 w-8 sm:h-7 sm:w-7" : "h-9 w-9 sm:h-8 sm:w-8"
        )}
      >
        <Plus aria-hidden="true" className="h-3.5 w-3.5" strokeWidth={2} />
      </LiquidButton>
    </div>
  );
}

"use client";

import React from "react";
import { motion } from "framer-motion";
import { cn } from "@/lib/utils";

export interface SegmentOption<T extends string> {
  value: T;
  label: string;
  icon?: React.ReactNode;
  badge?: number;
}

interface LiquidSegmentedControlProps<T extends string> {
  options: SegmentOption<T>[];
  value: T;
  onChange: (value: T) => void;
  layoutId: string;
  size?: "sm" | "md";
  className?: string;
  fullWidth?: boolean;
  ariaLabel?: string;
}

export function LiquidSegmentedControl<T extends string>({
  options,
  value,
  onChange,
  layoutId,
  size = "md",
  className,
  fullWidth = false,
  ariaLabel,
}: LiquidSegmentedControlProps<T>) {
  return (
    <div
      role="tablist"
      aria-label={ariaLabel}
      className={cn(
        "liquid-track relative inline-flex items-center p-[3px] rounded-[10px] gap-0.5",
        fullWidth && "w-full",
        className
      )}
    >
      {options.map((option) => {
        const isActive = option.value === value;
        return (
          <button
            key={option.value}
            type="button"
            role="tab"
            aria-selected={isActive}
            onClick={() => onChange(option.value)}
            className={cn(
              "relative z-10 inline-flex items-center justify-center gap-1.5 font-medium transition-colors duration-150 cursor-pointer rounded-[7px] active:scale-[0.98]",
              size === "sm"
                ? "h-9 sm:h-7 px-3 sm:px-2.5 text-xs"
                : "h-10 sm:h-8 px-3.5 sm:px-3 text-[13px]",
              fullWidth && "flex-1",
              isActive
                ? "text-[var(--ink)]"
                : "text-[var(--ink-muted)] hover:text-[var(--ink)]"
            )}
          >
            {isActive && (
              <motion.span
                layoutId={layoutId}
                transition={{
                  type: "spring",
                  stiffness: 460,
                  damping: 34,
                  mass: 0.72,
                }}
                className="liquid-pill absolute inset-0 rounded-[7px] -z-10"
              />
            )}
            {option.icon && (
              <span aria-hidden="true" className="shrink-0 opacity-85">
                {option.icon}
              </span>
            )}
            <span className="truncate">{option.label}</span>
            {typeof option.badge === "number" && (
              <span
                className={cn(
                  "ml-0.5 inline-flex items-center justify-center rounded-full px-1.5 min-w-[17px] h-[17px] text-[10px] font-semibold tabular-nums",
                  isActive
                    ? "bg-black/[0.07] dark:bg-white/15 text-[var(--ink)]"
                    : "bg-black/[0.04] dark:bg-white/8 text-[var(--ink-muted)]"
                )}
              >
                {option.badge}
              </span>
            )}
          </button>
        );
      })}
    </div>
  );
}

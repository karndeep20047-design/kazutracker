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
}

export function LiquidSegmentedControl<T extends string>({
  options,
  value,
  onChange,
  layoutId,
  size = "md",
  className,
  fullWidth = false,
}: LiquidSegmentedControlProps<T>) {
  return (
    <div
      role="tablist"
      className={cn(
        "liquid-track relative inline-flex items-center p-1 rounded-2xl gap-0.5",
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
              "relative z-10 inline-flex items-center justify-center gap-1.5 font-medium transition-colors duration-150 cursor-pointer rounded-[12px] active:scale-[0.97]",
              size === "sm" ? "h-8 px-2.5 text-xs" : "h-9 px-3.5 text-[13px]",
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
                  stiffness: 430,
                  damping: 32,
                  mass: 0.78,
                }}
                className="liquid-pill absolute inset-0 rounded-[12px] -z-10"
              />
            )}
            {option.icon && <span className="shrink-0 opacity-85">{option.icon}</span>}
            <span className="truncate">{option.label}</span>
            {typeof option.badge === "number" && (
              <span
                className={cn(
                  "ml-0.5 inline-flex items-center justify-center rounded-full px-1.5 min-w-[18px] h-[18px] text-[10px] font-semibold tabular-nums",
                  isActive
                    ? "bg-slate-900/8 dark:bg-white/15 text-[var(--ink)]"
                    : "bg-slate-900/5 dark:bg-white/8 text-[var(--ink-muted)]"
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

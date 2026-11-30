"use client";

import React, { useRef } from "react";
import { cn } from "@/lib/utils";

export interface LiquidButtonProps
  extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: "glass" | "primary" | "subtle" | "danger";
  size?: "xs" | "sm" | "md" | "lg" | "icon";
  pill?: boolean;
}

export const LiquidButton = React.forwardRef<HTMLButtonElement, LiquidButtonProps>(
  (
    {
      className,
      variant = "glass",
      size = "md",
      pill = false,
      children,
      onPointerMove,
      onPointerLeave,
      type = "button",
      ...props
    },
    ref
  ) => {
    const glowRef = useRef<HTMLSpanElement | null>(null);

    const handlePointerMove = (e: React.PointerEvent<HTMLButtonElement>) => {
      if (e.pointerType === "mouse" && glowRef.current) {
        const rect = e.currentTarget.getBoundingClientRect();
        const x = e.clientX - rect.left;
        const y = e.clientY - rect.top;
        glowRef.current.style.opacity = "1";
        glowRef.current.style.transform = `translate3d(${x - 56}px, ${y - 56}px, 0)`;
      }
      onPointerMove?.(e);
    };

    const handlePointerLeave = (e: React.PointerEvent<HTMLButtonElement>) => {
      if (glowRef.current) {
        glowRef.current.style.opacity = "0";
      }
      onPointerLeave?.(e);
    };

    const variantClasses = {
      glass: "liquid-glass text-[var(--ink)]",
      primary: "liquid-glass-primary text-white",
      subtle:
        "relative overflow-hidden bg-transparent text-[var(--ink-secondary)] border border-transparent hover:bg-[var(--surface-hover)] hover:text-[var(--ink)] active:scale-[0.97] transition-[transform,background-color,color] duration-150",
      danger:
        "liquid-glass !bg-rose-500/10 dark:!bg-rose-500/15 !border-rose-500/25 text-rose-700 dark:text-rose-300",
    }[variant];

    const sizeClasses = {
      xs: "h-9 sm:h-7 px-3 sm:px-2.5 text-xs gap-1.5",
      sm: "h-10 sm:h-8 px-3.5 sm:px-3 text-[13px] gap-1.5",
      md: "h-11 sm:h-9 px-4 sm:px-3.5 text-sm sm:text-[13px] gap-1.5",
      lg: "h-11 sm:h-10 px-5 sm:px-4 text-sm gap-2",
      icon: "h-10 w-10 sm:h-8 sm:w-8 p-0 justify-center",
    }[size];

    const radiusClass = pill ? "rounded-full" : "rounded-lg";

    return (
      <button
        ref={ref}
        type={type}
        onPointerMove={handlePointerMove}
        onPointerLeave={handlePointerLeave}
        className={cn(
          "inline-flex items-center justify-center font-medium tracking-[-0.01em] whitespace-nowrap cursor-pointer select-none disabled:opacity-40 disabled:pointer-events-none",
          variantClasses,
          sizeClasses,
          radiusClass,
          className
        )}
        {...props}
      >
        {(variant === "glass" || variant === "primary" || variant === "danger") && (
          <span
            ref={glowRef}
            aria-hidden="true"
            className="pointer-events-none absolute top-0 left-0 h-[112px] w-[112px] rounded-full opacity-0 transition-opacity duration-200"
            style={{
              background:
                variant === "primary"
                  ? "radial-gradient(circle, rgba(255,255,255,0.3) 0%, transparent 66%)"
                  : "radial-gradient(circle, rgba(255,255,255,0.5) 0%, transparent 66%)",
            }}
          />
        )}
        <span className="relative z-10 inline-flex items-center justify-center [gap:inherit]">
          {children}
        </span>
      </button>
    );
  }
);

LiquidButton.displayName = "LiquidButton";

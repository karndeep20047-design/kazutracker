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
        glowRef.current.style.transform = `translate3d(${x - 60}px, ${y - 60}px, 0)`;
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
        "relative overflow-hidden bg-transparent text-[var(--ink-secondary)] border border-transparent hover:bg-slate-900/[0.04] dark:hover:bg-white/[0.07] active:scale-[0.965] transition-[transform,background-color,color] duration-150",
      danger:
        "liquid-glass !bg-rose-500/12 dark:!bg-rose-500/18 !border-rose-500/25 text-rose-700 dark:text-rose-300 hover:!bg-rose-500/20",
    }[variant];

    const sizeClasses = {
      xs: "h-7 px-2.5 text-xs gap-1.5",
      sm: "h-9 px-3.5 text-xs sm:text-[13px] gap-1.5",
      md: "h-10 px-4 text-sm gap-2",
      lg: "h-11 px-5 text-sm gap-2",
      icon: "h-9 w-9 p-0 justify-center",
    }[size];

    const radiusClass = pill ? "rounded-full" : size === "xs" ? "rounded-lg" : "rounded-xl";

    return (
      <button
        ref={ref}
        type={type}
        onPointerMove={handlePointerMove}
        onPointerLeave={handlePointerLeave}
        className={cn(
          "inline-flex items-center justify-center font-medium tracking-[-0.01em] whitespace-nowrap cursor-pointer select-none disabled:opacity-45 disabled:pointer-events-none",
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
            className="pointer-events-none absolute top-0 left-0 h-[120px] w-[120px] rounded-full opacity-0 transition-opacity duration-200"
            style={{
              background:
                variant === "primary"
                  ? "radial-gradient(circle, rgba(255,255,255,0.34) 0%, transparent 68%)"
                  : "radial-gradient(circle, rgba(255,255,255,0.55) 0%, transparent 68%)",
              willChange: "transform, opacity",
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

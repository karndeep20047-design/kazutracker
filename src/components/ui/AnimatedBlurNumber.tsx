"use client";

import React, { useEffect, useMemo, useRef } from "react";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { cn } from "@/lib/utils";

interface AnimatedBlurNumberProps {
  value: number;
  className?: string;
  format?: boolean;
  prefix?: string;
  suffix?: string;
}

/**
 * iOS-inspired per-digit animated blur counter.
 * Only digits that actually change roll vertically with motion blur & spring settle,
 * while unchanged digits stay crisp and locked in place.
 */
export function AnimatedBlurNumber({
  value,
  className,
  format = true,
  prefix,
  suffix,
}: AnimatedBlurNumberProps) {
  const prefersReducedMotion = useReducedMotion();
  const prevValueRef = useRef<number>(value);
  const direction = value >= prevValueRef.current ? 1 : -1;

  useEffect(() => {
    prevValueRef.current = value;
  }, [value]);

  const formatted = useMemo(() => {
    const safe = Number.isFinite(value) ? Math.round(value) : 0;
    return format ? safe.toLocaleString("en-US") : String(safe);
  }, [value, format]);

  const chars = useMemo(() => {
    const arr = formatted.split("");
    // Assign stable positional keys from the right (units, tens, hundreds...)
    // so adding a digit (9 -> 10) doesn't shift existing right-hand slots unnecessarily
    return arr.map((char, idx) => ({
      char,
      slotFromRight: arr.length - 1 - idx,
      isDigit: /\d/.test(char),
    }));
  }, [formatted]);

  return (
    <span
      className={cn(
        "inline-flex items-baseline tabular-nums select-none",
        className
      )}
    >
      <span className="sr-only">
        {prefix}
        {formatted}
        {suffix}
      </span>

      {prefix && (
        <span aria-hidden="true" className="mr-0.5">
          {prefix}
        </span>
      )}

      <span aria-hidden="true" className="inline-flex items-center">
        {chars.map(({ char, slotFromRight, isDigit }) => {
          if (!isDigit) {
            return (
              <span
                key={`sep-${slotFromRight}`}
                className="inline-block opacity-75"
              >
                {char}
              </span>
            );
          }

          return (
            <span
              key={`slot-${slotFromRight}`}
              className="relative inline-flex justify-center overflow-hidden h-[1.26em] leading-[1.26em] px-[0.05em] -mx-[0.05em]"
              style={{ minWidth: "0.66em" }}
            >
              <AnimatePresence mode="popLayout" initial={false} custom={direction}>
                <motion.span
                  key={char}
                  custom={direction}
                  initial={
                    prefersReducedMotion
                      ? { opacity: 0 }
                      : {
                          y: direction > 0 ? "58%" : "-58%",
                          opacity: 0,
                          filter: "blur(5px)",
                          scale: 0.88,
                        }
                  }
                  animate={
                    prefersReducedMotion
                      ? { opacity: 1 }
                      : {
                          y: "0%",
                          opacity: 1,
                          filter: "blur(0px)",
                          scale: 1,
                        }
                  }
                  exit={
                    prefersReducedMotion
                      ? { opacity: 0 }
                      : {
                          y: direction > 0 ? "-58%" : "58%",
                          opacity: 0,
                          filter: "blur(5px)",
                          scale: 0.88,
                        }
                  }
                  transition={
                    prefersReducedMotion
                      ? { duration: 0.12 }
                      : {
                          type: "spring",
                          stiffness: 380,
                          damping: 29,
                          mass: 0.72,
                        }
                  }
                  className="inline-block will-change-transform"
                >
                  {char}
                </motion.span>
              </AnimatePresence>
            </span>
          );
        })}
      </span>

      {suffix && (
        <span aria-hidden="true" className="ml-1 text-[0.72em] font-medium opacity-70">
          {suffix}
        </span>
      )}
    </span>
  );
}

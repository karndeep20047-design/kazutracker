"use client";

import React from "react";
import { List, Tag } from "lucide-react";
import { type ProductItem, getItemTotal, getSubTotal } from "@/lib/types";
import { AnimatedBlurNumber } from "@/components/ui/AnimatedBlurNumber";

interface ListViewProps {
  items: ProductItem[];
  orientation: "vertical" | "horizontal";
  sessionNameById?: Map<string, string>;
}

export function ListView({ items, orientation, sessionNameById }: ListViewProps) {
  if (items.length === 0) {
    return (
      <div className="mac-group rounded-xl p-10 text-center">
        <List
          aria-hidden="true"
          className="h-7 w-7 mx-auto text-[var(--ink-muted)] opacity-60 mb-2"
          strokeWidth={1.6}
        />
        <p className="text-[14px] font-medium text-[var(--ink)]">No items in list yet</p>
        <p className="text-xs text-[var(--ink-muted)] mt-1">
          Start counting products to see them organized here.
        </p>
      </div>
    );
  }

  if (orientation === "vertical") {
    return (
      <div className="mac-group rounded-xl divide-y divide-[var(--hairline)] overflow-hidden">
        {items.map((item, idx) => {
          const total = getItemTotal(item);
          const subTotal = getSubTotal(item);
          const hasSubs = item.subItems.length > 0;
          const sessionTitle = sessionNameById?.get(item.sessionId);

          return (
            <div
              key={item.id}
              className={`px-4 transition-colors hover:bg-[var(--surface-subtle)] ${
                hasSubs ? "py-3.5" : "py-2.5"
              }`}
            >
              <div className="flex items-start sm:items-center justify-between gap-3">
                <div className="flex items-baseline gap-3 min-w-0">
                  <span className="font-mono text-xs text-[var(--ink-muted)] tabular-nums w-5 shrink-0">
                    {String(idx + 1).padStart(2, "0")}
                  </span>
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-baseline gap-2">
                      <span className="font-medium text-[14px] text-[var(--ink)] leading-snug break-words">
                        {item.name}
                      </span>
                      <span className="text-xs text-[var(--ink-muted)]">{item.unit}</span>
                      {sessionTitle && (
                        <span className="text-[11px] text-[var(--ink-muted)]">
                          · {sessionTitle}
                        </span>
                      )}
                    </div>

                    {hasSubs && (
                      <div className="flex flex-wrap items-center gap-1.5 mt-2">
                        <span className="text-[11px] font-mono text-[var(--ink-muted)] tabular-nums mr-1">
                          General {item.baseQuantity}
                        </span>
                        {item.subItems.map((sub) => (
                          <span
                            key={sub.id}
                            className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-[var(--surface-grouped)] dark:bg-white/[0.06] border border-[var(--hairline)] text-xs text-[var(--ink)]"
                          >
                            <Tag aria-hidden="true" className="h-2.5 w-2.5 text-[var(--accent)]" />
                            <span>{sub.note}</span>
                            <span className="font-mono font-semibold tabular-nums">
                              +{sub.quantity}
                            </span>
                          </span>
                        ))}
                      </div>
                    )}
                  </div>
                </div>

                <div className="text-right shrink-0 pl-2">
                  <div className="font-mono text-[16px] font-semibold text-[var(--ink)] tabular-nums leading-tight">
                    <AnimatedBlurNumber value={total} />
                  </div>
                  {subTotal > 0 && (
                    <div className="text-[11px] font-mono text-emerald-600 dark:text-emerald-400 tabular-nums">
                      incl. {subTotal} noted
                    </div>
                  )}
                </div>
              </div>
            </div>
          );
        })}
      </div>
    );
  }

  // Horizontal content-adaptive layout: card widths scale naturally by line length + sub-notes
  return (
    <div className="flex flex-wrap gap-2.5">
      {items.map((item) => {
        const total = getItemTotal(item);
        const subTotal = getSubTotal(item);
        const subChars = item.subItems.reduce((acc, s) => acc + s.note.length + 6, 0);
        const contentWeight = item.name.length + subChars;

        const basisPx =
          contentWeight > 62 ? 330 : contentWeight > 34 ? 265 : 205;
        const growFactor =
          contentWeight > 62 ? 1.65 : contentWeight > 34 ? 1.2 : 1;

        const sessionTitle = sessionNameById?.get(item.sessionId);

        return (
          <div
            key={item.id}
            style={{ flex: `${growFactor} 1 ${basisPx}px` }}
            className="mac-group rounded-xl p-3.5 flex flex-col justify-between gap-2.5 min-w-[195px] max-w-full"
          >
            <div className="flex items-start justify-between gap-3">
              <div className="min-w-0">
                <h3 className="font-medium text-[14px] tracking-[-0.015em] text-[var(--ink)] leading-snug break-words">
                  {item.name}
                </h3>
                <div className="flex items-center gap-1.5 mt-0.5 text-[11px] text-[var(--ink-muted)]">
                  <span>{item.unit}</span>
                  {item.sku && (
                    <>
                      <span>·</span>
                      <span className="font-mono">{item.sku}</span>
                    </>
                  )}
                  {sessionTitle && (
                    <>
                      <span>·</span>
                      <span className="truncate max-w-[140px]">{sessionTitle}</span>
                    </>
                  )}
                </div>
              </div>

              <div className="shrink-0 text-right">
                <div className="font-mono text-[18px] font-semibold text-[var(--accent)] tabular-nums leading-none">
                  <AnimatedBlurNumber value={total} />
                </div>
                {subTotal > 0 && (
                  <div className="text-[11px] font-mono text-[var(--ink-muted)] tabular-nums mt-1">
                    {item.baseQuantity} + {subTotal}
                  </div>
                )}
              </div>
            </div>

            {item.subItems.length > 0 && (
              <div className="pt-2 border-t border-[var(--hairline)] flex flex-wrap gap-1.5">
                {item.subItems.map((sub) => (
                  <span
                    key={sub.id}
                    className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-[var(--surface-grouped)] dark:bg-white/[0.06] border border-[var(--hairline)] text-xs text-[var(--ink)]"
                  >
                    <Tag aria-hidden="true" className="h-2.5 w-2.5 text-[var(--accent)] shrink-0" />
                    <span className="truncate max-w-[150px]">{sub.note}</span>
                    <span className="font-mono font-semibold tabular-nums">
                      {sub.quantity}
                    </span>
                  </span>
                ))}
              </div>
            )}
          </div>
        );
      })}
    </div>
  );
}

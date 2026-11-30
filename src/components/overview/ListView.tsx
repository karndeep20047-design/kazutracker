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

/**
 * Adaptive line-size aware list:
 * - Vertical mode: compact sleek rows when no sub-notes, gracefully expanded breathing room when sub-notes exist.
 * - Horizontal mode: flex-wrap layout where each card's ideal width adapts proportionally to its content & line length
 *   so short items sit tightly together and longer items / multi-note items get wider tracks without wasted whitespace.
 */
export function ListView({ items, orientation, sessionNameById }: ListViewProps) {
  if (items.length === 0) {
    return (
      <div className="glass-panel rounded-3xl p-10 text-center">
        <List className="h-8 w-8 mx-auto text-[var(--ink-muted)] opacity-60 mb-2" />
        <p className="text-sm font-medium text-[var(--ink)]">No items in list yet</p>
        <p className="text-xs text-[var(--ink-muted)] mt-1">
          Start counting products to see them organized here.
        </p>
      </div>
    );
  }

  if (orientation === "vertical") {
    return (
      <div className="glass-panel rounded-3xl divide-y divide-[var(--hairline)] overflow-hidden">
        {items.map((item, idx) => {
          const total = getItemTotal(item);
          const subTotal = getSubTotal(item);
          const hasSubs = item.subItems.length > 0;
          const sessionTitle = sessionNameById?.get(item.sessionId);

          return (
            <div
              key={item.id}
              className={`px-4 sm:px-5 transition-colors hover:bg-slate-900/[0.018] dark:hover:bg-white/[0.02] ${
                hasSubs ? "py-4" : "py-3"
              }`}
            >
              <div className="flex items-start sm:items-center justify-between gap-3">
                <div className="flex items-baseline gap-3 min-w-0">
                  <span className="font-mono text-xs text-[var(--ink-muted)] tabular-nums w-5 shrink-0">
                    {String(idx + 1).padStart(2, "0")}
                  </span>
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-semibold text-[15px] text-[var(--ink)] leading-snug break-words">
                        {item.name}
                      </span>
                      <span className="px-2 py-0.5 rounded-md text-[11px] font-medium bg-slate-900/[0.05] dark:bg-white/[0.08] text-[var(--ink-muted)]">
                        {item.unit}
                      </span>
                      {sessionTitle && (
                        <span className="text-[11px] text-[var(--ink-muted)]">
                          {sessionTitle}
                        </span>
                      )}
                    </div>

                    {hasSubs && (
                      <div className="flex flex-wrap items-center gap-1.5 mt-2">
                        <span className="text-[11px] font-mono text-[var(--ink-muted)] tabular-nums mr-1">
                          Base {item.baseQuantity}
                        </span>
                        {item.subItems.map((sub) => (
                          <span
                            key={sub.id}
                            className="inline-flex items-center gap-1 px-2 py-0.5 rounded-lg bg-sky-500/[0.09] dark:bg-sky-400/[0.12] border border-sky-500/20 text-xs text-[var(--ink)]"
                          >
                            <Tag className="h-2.5 w-2.5 text-sky-600 dark:text-sky-400" />
                            <span>{sub.note}</span>
                            <span className="font-mono font-semibold text-sky-700 dark:text-sky-300 tabular-nums">
                              +{sub.quantity}
                            </span>
                          </span>
                        ))}
                      </div>
                    )}
                  </div>
                </div>

                <div className="text-right shrink-0 pl-2">
                  <div className="font-mono text-lg font-bold text-[var(--ink)] tabular-nums leading-tight">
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

  // Horizontal content-adaptive layout: scales item basis based on line length + notes count
  return (
    <div className="flex flex-wrap gap-3">
      {items.map((item) => {
        const total = getItemTotal(item);
        const subTotal = getSubTotal(item);
        const subChars = item.subItems.reduce((acc, s) => acc + s.note.length + 6, 0);
        const contentWeight = item.name.length + subChars;

        // Dynamically size card width to match content length with balanced whitespace
        const basisPx =
          contentWeight > 62 ? 340 : contentWeight > 34 ? 275 : 215;
        const growFactor =
          contentWeight > 62 ? 1.7 : contentWeight > 34 ? 1.25 : 1;

        const sessionTitle = sessionNameById?.get(item.sessionId);

        return (
          <div
            key={item.id}
            style={{
              flex: `${growFactor} 1 ${basisPx}px`,
            }}
            className="glass-panel rounded-2xl p-4 flex flex-col justify-between gap-3 min-w-[200px] max-w-full"
          >
            <div className="flex items-start justify-between gap-3">
              <div className="min-w-0">
                <h3 className="font-semibold text-[15px] tracking-[-0.015em] text-[var(--ink)] leading-snug break-words">
                  {item.name}
                </h3>
                <div className="flex items-center gap-1.5 mt-1 text-[11px] text-[var(--ink-muted)]">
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
                <div className="font-mono text-xl font-bold text-[var(--accent)] tabular-nums leading-none">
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
              <div className="pt-2.5 border-t border-[var(--hairline)] flex flex-wrap gap-1.5">
                {item.subItems.map((sub) => (
                  <span
                    key={sub.id}
                    className="inline-flex items-center gap-1 px-2 py-0.5 rounded-lg bg-sky-500/[0.08] dark:bg-sky-400/[0.11] border border-sky-500/20 text-xs text-[var(--ink)]"
                  >
                    <Tag className="h-2.5 w-2.5 text-sky-600 dark:text-sky-400 shrink-0" />
                    <span className="truncate max-w-[150px]">{sub.note}</span>
                    <span className="font-mono font-semibold text-sky-700 dark:text-sky-300 tabular-nums">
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

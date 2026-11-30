"use client";

import React, { useMemo, useState } from "react";
import { ArrowUpDown, Table2, Tag } from "lucide-react";
import { type ProductItem, getItemTotal, getSubTotal } from "@/lib/types";
import { AnimatedBlurNumber } from "@/components/ui/AnimatedBlurNumber";

interface SheetViewProps {
  items: ProductItem[];
  showSessionColumn?: boolean;
  sessionNameById?: Map<string, string>;
}

type SortField = "name" | "base" | "noted" | "total";

export function SheetView({
  items,
  showSessionColumn = false,
  sessionNameById,
}: SheetViewProps) {
  const [sortField, setSortField] = useState<SortField>("total");
  const [sortAsc, setSortAsc] = useState(false);

  const toggleSort = (field: SortField) => {
    if (sortField === field) {
      setSortAsc((prev) => !prev);
    } else {
      setSortField(field);
      setSortAsc(field === "name");
    }
  };

  const sorted = useMemo(() => {
    return [...items].sort((a, b) => {
      let cmp = 0;
      if (sortField === "name") cmp = a.name.localeCompare(b.name);
      else if (sortField === "base") cmp = a.baseQuantity - b.baseQuantity;
      else if (sortField === "noted") cmp = getSubTotal(a) - getSubTotal(b);
      else cmp = getItemTotal(a) - getItemTotal(b);
      return sortAsc ? cmp : -cmp;
    });
  }, [items, sortField, sortAsc]);

  const totals = useMemo(() => {
    return items.reduce(
      (acc, item) => {
        const sub = getSubTotal(item);
        acc.base += item.baseQuantity;
        acc.noted += sub;
        acc.grand += item.baseQuantity + sub;
        return acc;
      },
      { base: 0, noted: 0, grand: 0 }
    );
  }, [items]);

  if (items.length === 0) {
    return (
      <div className="glass-panel rounded-3xl p-10 text-center">
        <Table2 className="h-8 w-8 mx-auto text-[var(--ink-muted)] opacity-60 mb-2" />
        <p className="text-sm font-medium text-[var(--ink)]">Sheet is empty</p>
        <p className="text-xs text-[var(--ink-muted)] mt-1">
          Products you count will appear here automatically in spreadsheet format.
        </p>
      </div>
    );
  }

  return (
    <div className="glass-panel rounded-3xl overflow-hidden">
      <div className="overflow-x-auto overscroll-x-contain">
        <table className="w-full border-collapse text-left text-sm">
          <thead>
            <tr className="border-b border-[var(--hairline)] bg-slate-900/[0.025] dark:bg-white/[0.03] text-xs font-semibold text-[var(--ink-secondary)]">
              <th className="py-3 pl-4 pr-2 w-10 text-center text-[var(--ink-muted)]">#</th>
              <th className="py-3 px-3">
                <button
                  type="button"
                  onClick={() => toggleSort("name")}
                  className="inline-flex items-center gap-1 hover:text-[var(--ink)] cursor-pointer"
                >
                  Product
                  <ArrowUpDown className="h-3 w-3 opacity-60" />
                </button>
              </th>
              {showSessionColumn && <th className="py-3 px-3 whitespace-nowrap">Transfer</th>}
              <th className="py-3 px-3 whitespace-nowrap">Unit</th>
              <th className="py-3 px-3 whitespace-nowrap text-right">
                <button
                  type="button"
                  onClick={() => toggleSort("base")}
                  className="inline-flex items-center gap-1 hover:text-[var(--ink)] cursor-pointer ml-auto"
                >
                  General
                  <ArrowUpDown className="h-3 w-3 opacity-60" />
                </button>
              </th>
              <th className="py-3 px-3">Sub-Notes</th>
              <th className="py-3 px-3 whitespace-nowrap text-right">
                <button
                  type="button"
                  onClick={() => toggleSort("noted")}
                  className="inline-flex items-center gap-1 hover:text-[var(--ink)] cursor-pointer ml-auto"
                >
                  Noted
                  <ArrowUpDown className="h-3 w-3 opacity-60" />
                </button>
              </th>
              <th className="py-3 pl-3 pr-5 whitespace-nowrap text-right">
                <button
                  type="button"
                  onClick={() => toggleSort("total")}
                  className="inline-flex items-center gap-1 hover:text-[var(--ink)] cursor-pointer ml-auto"
                >
                  Total
                  <ArrowUpDown className="h-3 w-3 opacity-60" />
                </button>
              </th>
            </tr>
          </thead>

          <tbody className="divide-y divide-[var(--hairline)]">
            {sorted.map((item, idx) => {
              const subQty = getSubTotal(item);
              const total = getItemTotal(item);
              const hasSubs = item.subItems.length > 0;

              return (
                <tr
                  key={item.id}
                  className="transition-colors hover:bg-slate-900/[0.02] dark:hover:bg-white/[0.025]"
                >
                  <td className="py-3 pl-4 pr-2 text-center font-mono text-xs text-[var(--ink-muted)] tabular-nums">
                    {idx + 1}
                  </td>
                  <td className="py-3 px-3 min-w-[160px] max-w-[300px]">
                    <div className="font-semibold text-[var(--ink)] leading-snug">
                      {item.name}
                    </div>
                    {item.sku && (
                      <div className="font-mono text-[11px] text-[var(--ink-muted)] mt-0.5">
                        {item.sku}
                      </div>
                    )}
                  </td>
                  {showSessionColumn && (
                    <td className="py-3 px-3 text-xs text-[var(--ink-muted)] whitespace-nowrap">
                      {sessionNameById?.get(item.sessionId) ?? "—"}
                    </td>
                  )}
                  <td className="py-3 px-3 whitespace-nowrap">
                    <span className="inline-flex items-center px-2 py-0.5 rounded-md text-xs font-medium bg-slate-900/[0.05] dark:bg-white/[0.08] text-[var(--ink-secondary)]">
                      {item.unit}
                    </span>
                  </td>
                  <td className="py-3 px-3 text-right font-mono text-[13px] text-[var(--ink-secondary)] tabular-nums whitespace-nowrap">
                    {item.baseQuantity.toLocaleString()}
                  </td>
                  <td className="py-3 px-3 min-w-[150px] max-w-[360px]">
                    {hasSubs ? (
                      <div className="flex flex-wrap gap-1.5">
                        {item.subItems.map((sub) => (
                          <span
                            key={sub.id}
                            className="inline-flex items-center gap-1 px-2 py-0.5 rounded-lg bg-sky-500/[0.09] dark:bg-sky-400/[0.12] border border-sky-500/20 text-xs text-[var(--ink)]"
                          >
                            <Tag className="h-2.5 w-2.5 text-sky-600 dark:text-sky-400 shrink-0" />
                            <span>{sub.note}</span>
                            <span className="font-mono font-semibold text-sky-700 dark:text-sky-300 tabular-nums">
                              {sub.quantity}
                            </span>
                          </span>
                        ))}
                      </div>
                    ) : (
                      <span className="text-xs text-[var(--ink-muted)]/60">—</span>
                    )}
                  </td>
                  <td className="py-3 px-3 text-right font-mono text-[13px] text-emerald-600 dark:text-emerald-400 tabular-nums whitespace-nowrap">
                    {subQty > 0 ? `+${subQty.toLocaleString()}` : "0"}
                  </td>
                  <td className="py-3 pl-3 pr-5 text-right font-mono text-[14px] font-bold text-[var(--ink)] tabular-nums whitespace-nowrap">
                    <AnimatedBlurNumber value={total} />
                  </td>
                </tr>
              );
            })}
          </tbody>

          <tfoot>
            <tr className="border-t-2 border-[var(--hairline)] bg-slate-900/[0.03] dark:bg-white/[0.04] font-semibold">
              <td className="py-3.5 pl-4 pr-2" />
              <td className="py-3.5 px-3 text-xs uppercase tracking-wider text-[var(--ink-secondary)]">
                Total ({items.length} {items.length === 1 ? "item" : "items"})
              </td>
              {showSessionColumn && <td className="py-3.5 px-3" />}
              <td className="py-3.5 px-3" />
              <td className="py-3.5 px-3 text-right font-mono text-xs text-[var(--ink-secondary)] tabular-nums">
                {totals.base.toLocaleString()}
              </td>
              <td className="py-3.5 px-3" />
              <td className="py-3.5 px-3 text-right font-mono text-xs text-emerald-600 dark:text-emerald-400 tabular-nums">
                +{totals.noted.toLocaleString()}
              </td>
              <td className="py-3.5 pl-3 pr-5 text-right font-mono text-base font-bold text-[var(--accent)] tabular-nums">
                <AnimatedBlurNumber value={totals.grand} />
              </td>
            </tr>
          </tfoot>
        </table>
      </div>
    </div>
  );
}

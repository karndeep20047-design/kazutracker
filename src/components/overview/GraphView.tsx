"use client";

import React, { useEffect, useMemo, useState } from "react";
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { BarChart3, Tag } from "lucide-react";
import { type ProductItem, getItemTotal, getSubTotal } from "@/lib/types";
import { AnimatedBlurNumber } from "@/components/ui/AnimatedBlurNumber";

interface GraphViewProps {
  items: ProductItem[];
}

export function GraphView({ items }: GraphViewProps) {
  const [isMobile, setIsMobile] = useState(false);

  useEffect(() => {
    const mq = window.matchMedia("(max-width: 639px)");
    const update = () => setIsMobile(mq.matches);
    update();
    mq.addEventListener("change", update);
    return () => mq.removeEventListener("change", update);
  }, []);

  const chartData = useMemo(
    () =>
      items.map((item) => {
        const subQty = getSubTotal(item);
        const total = getItemTotal(item);
        const maxChars = isMobile ? 14 : 22;
        return {
          name:
            item.name.length > maxChars
              ? `${item.name.slice(0, maxChars - 1)}…`
              : item.name,
          fullName: item.name,
          unit: item.unit,
          base: item.baseQuantity,
          noted: subQty,
          total,
        };
      }),
    [items, isMobile]
  );

  const noteDistribution = useMemo(() => {
    const map = new Map<string, number>();
    for (const item of items) {
      for (const sub of item.subItems) {
        const key = sub.note.trim();
        map.set(key, (map.get(key) ?? 0) + sub.quantity);
      }
    }
    return Array.from(map.entries())
      .map(([note, quantity]) => ({ note, quantity }))
      .sort((a, b) => b.quantity - a.quantity);
  }, [items]);

  const totalNotedAll = useMemo(
    () => noteDistribution.reduce((s, n) => s + n.quantity, 0),
    [noteDistribution]
  );

  if (items.length === 0) {
    return (
      <div className="glass-panel rounded-3xl p-10 text-center">
        <BarChart3 className="h-8 w-8 mx-auto text-[var(--ink-muted)] opacity-60 mb-2" />
        <p className="text-sm font-medium text-[var(--ink)]">No data to graph yet</p>
        <p className="text-xs text-[var(--ink-muted)] mt-1">
          Add products in your Stock In workspace to visualize counts here.
        </p>
      </div>
    );
  }

  // Always use horizontal bars on mobile or when > 4 items so labels never collide
  const useHorizontalBars = isMobile || items.length > 4;
  const chartHeight = useHorizontalBars
    ? Math.min(620, Math.max(240, items.length * 48 + 56))
    : 320;

  return (
    <div className="space-y-4">
      <div className="glass-panel rounded-3xl p-4 sm:p-6">
        <div className="flex flex-wrap items-center justify-between gap-2 mb-5">
          <div>
            <h3 className="text-sm sm:text-base font-semibold tracking-[-0.015em] text-[var(--ink)]">
              Product Quantities Breakdown
            </h3>
            <p className="text-xs text-[var(--ink-muted)]">
              General count vs. sub-noted units per product
            </p>
          </div>
          <div className="flex items-center gap-4 text-xs text-[var(--ink-secondary)]">
            <span className="inline-flex items-center gap-1.5">
              <span className="h-2.5 w-2.5 rounded-sm bg-[#007AFF]" />
              General
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="h-2.5 w-2.5 rounded-sm bg-[#10B981]" />
              Sub-Noted
            </span>
          </div>
        </div>

        <div style={{ width: "100%", height: chartHeight }}>
          <ResponsiveContainer width="100%" height="100%">
            <BarChart
              data={chartData}
              layout={useHorizontalBars ? "vertical" : "horizontal"}
              margin={
                useHorizontalBars
                  ? { top: 4, right: 20, left: 8, bottom: 4 }
                  : { top: 8, right: 12, left: -12, bottom: 10 }
              }
              barCategoryGap="24%"
            >
              <CartesianGrid
                strokeDasharray="3 4"
                stroke="currentColor"
                className="text-slate-900/8 dark:text-white/10"
                horizontal={!useHorizontalBars}
                vertical={useHorizontalBars}
              />
              {useHorizontalBars ? (
                <>
                  <XAxis
                    type="number"
                    tick={{ fontSize: 12, fill: "var(--ink-muted)" }}
                    axisLine={false}
                    tickLine={false}
                  />
                  <YAxis
                    type="category"
                    dataKey="name"
                    width={isMobile ? 104 : 140}
                    tick={{ fontSize: isMobile ? 11 : 12, fill: "var(--ink-secondary)" }}
                    axisLine={false}
                    tickLine={false}
                  />
                </>
              ) : (
                <>
                  <XAxis
                    dataKey="name"
                    tick={{ fontSize: 12, fill: "var(--ink-secondary)" }}
                    axisLine={false}
                    tickLine={false}
                    interval={0}
                  />
                  <YAxis
                    tick={{ fontSize: 12, fill: "var(--ink-muted)" }}
                    axisLine={false}
                    tickLine={false}
                  />
                </>
              )}

              <Tooltip
                cursor={{ fill: "rgba(100, 116, 139, 0.08)" }}
                content={({ active, payload }) => {
                  if (!active || !payload?.length) return null;
                  const row = payload[0].payload as (typeof chartData)[number];
                  return (
                    <div className="glass-panel rounded-2xl px-3.5 py-2.5 text-xs shadow-lg">
                      <div className="font-semibold text-[var(--ink)] mb-1.5">
                        {row.fullName}
                      </div>
                      <div className="space-y-1 font-mono tabular-nums">
                        <div className="flex items-center justify-between gap-5 text-[var(--ink-secondary)]">
                          <span>General:</span>
                          <span className="font-semibold text-[var(--ink)]">
                            {row.base} {row.unit}
                          </span>
                        </div>
                        <div className="flex items-center justify-between gap-5 text-emerald-600 dark:text-emerald-400">
                          <span>Sub-noted:</span>
                          <span className="font-semibold">
                            {row.noted} {row.unit}
                          </span>
                        </div>
                        <div className="pt-1 mt-1 border-t border-[var(--hairline)] flex items-center justify-between gap-5 text-[var(--ink)]">
                          <span>Total:</span>
                          <span className="font-bold">
                            {row.total} {row.unit}
                          </span>
                        </div>
                      </div>
                    </div>
                  );
                }}
              />

              <Bar
                dataKey="base"
                stackId="qty"
                fill="#007AFF"
                radius={useHorizontalBars ? [4, 0, 0, 4] : [0, 0, 6, 6]}
                maxBarSize={44}
              />
              <Bar
                dataKey="noted"
                stackId="qty"
                fill="#10B981"
                radius={useHorizontalBars ? [0, 6, 6, 0] : [6, 6, 0, 0]}
                maxBarSize={44}
              />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* Sub-Notes Distribution Panel (only renders when sub-notes exist) */}
      {noteDistribution.length > 0 && (
        <div className="glass-panel rounded-3xl p-4 sm:p-5">
          <div className="flex items-center justify-between gap-2 mb-3.5">
            <div className="flex items-center gap-2">
              <Tag className="h-4 w-4 text-[var(--accent)]" />
              <h3 className="text-sm font-semibold text-[var(--ink)]">
                Sub-Note Breakdown
              </h3>
            </div>
            <span className="text-xs font-mono text-[var(--ink-muted)] tabular-nums">
              <AnimatedBlurNumber value={totalNotedAll} suffix="noted units" />
            </span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
            {noteDistribution.map((entry) => {
              const pct =
                totalNotedAll > 0
                  ? Math.round((entry.quantity / totalNotedAll) * 100)
                  : 0;
              return (
                <div
                  key={entry.note}
                  className="rounded-2xl p-3 bg-slate-900/[0.025] dark:bg-white/[0.035] border border-[var(--hairline)]"
                >
                  <div className="flex items-center justify-between gap-2 text-xs mb-2">
                    <span className="font-medium text-[var(--ink)] truncate">
                      {entry.note}
                    </span>
                    <span className="font-mono font-semibold text-[var(--ink)] tabular-nums shrink-0">
                      {entry.quantity} <span className="text-[var(--ink-muted)] font-normal">({pct}%)</span>
                    </span>
                  </div>
                  <div className="h-1.5 w-full rounded-full bg-slate-900/[0.07] dark:bg-white/[0.09] overflow-hidden">
                    <div
                      className="h-full rounded-full bg-gradient-to-r from-[#007AFF] to-[#10B981] transition-all duration-300"
                      style={{ width: `${Math.max(6, pct)}%` }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}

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
      <div className="mac-group rounded-xl p-10 text-center">
        <BarChart3
          aria-hidden="true"
          className="h-7 w-7 mx-auto text-[var(--ink-muted)] opacity-60 mb-2"
          strokeWidth={1.6}
        />
        <p className="text-[14px] font-medium text-[var(--ink)]">No data to chart yet</p>
        <p className="text-xs text-[var(--ink-muted)] mt-1">
          Add products in the Count workspace to visualize totals here.
        </p>
      </div>
    );
  }

  const useHorizontalBars = isMobile || items.length > 4;
  const chartHeight = useHorizontalBars
    ? Math.min(600, Math.max(240, items.length * 46 + 52))
    : 310;

  return (
    <div className="space-y-4">
      <div className="mac-group rounded-xl p-4 sm:p-5">
        <div className="flex flex-wrap items-center justify-between gap-2 mb-5">
          <div>
            <h2 className="text-[14px] font-semibold tracking-[-0.015em] text-[var(--ink)]">
              Quantities by Product
            </h2>
            <p className="text-xs text-[var(--ink-muted)]">
              General count and sub-noted quantities stacked per item
            </p>
          </div>
          <div className="flex items-center gap-4 text-xs text-[var(--ink-secondary)]">
            <span className="inline-flex items-center gap-1.5">
              <span aria-hidden="true" className="h-2 w-2 rounded-xs bg-[#007AFF]" />
              General
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span aria-hidden="true" className="h-2 w-2 rounded-xs bg-[#34C759]" />
              Sub-noted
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
                  ? { top: 4, right: 16, left: 4, bottom: 4 }
                  : { top: 8, right: 12, left: -14, bottom: 8 }
              }
              barCategoryGap="26%"
            >
              <CartesianGrid
                strokeDasharray="2 4"
                stroke="var(--hairline)"
                horizontal={!useHorizontalBars}
                vertical={useHorizontalBars}
              />
              {useHorizontalBars ? (
                <>
                  <XAxis
                    type="number"
                    tick={{ fontSize: 11, fill: "var(--ink-muted)" }}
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
                    tick={{ fontSize: 11, fill: "var(--ink-muted)" }}
                    axisLine={false}
                    tickLine={false}
                  />
                </>
              )}

              <Tooltip
                cursor={{ fill: "var(--surface-subtle)" }}
                content={({ active, payload }) => {
                  if (!active || !payload?.length) return null;
                  const row = payload[0].payload as (typeof chartData)[number];
                  return (
                    <div className="mac-sheet rounded-xl px-3 py-2 text-xs">
                      <div className="font-semibold text-[var(--ink)] mb-1">
                        {row.fullName}
                      </div>
                      <div className="space-y-0.5 font-mono tabular-nums">
                        <div className="flex items-center justify-between gap-5 text-[var(--ink-secondary)]">
                          <span>General</span>
                          <span className="font-medium text-[var(--ink)]">
                            {row.base} {row.unit}
                          </span>
                        </div>
                        <div className="flex items-center justify-between gap-5 text-emerald-600 dark:text-emerald-400">
                          <span>Sub-noted</span>
                          <span className="font-medium">
                            {row.noted} {row.unit}
                          </span>
                        </div>
                        <div className="pt-1 mt-1 border-t border-[var(--hairline)] flex items-center justify-between gap-5 text-[var(--ink)] font-semibold">
                          <span>Total</span>
                          <span>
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
                radius={useHorizontalBars ? [3, 0, 0, 3] : [0, 0, 4, 4]}
                maxBarSize={38}
              />
              <Bar
                dataKey="noted"
                stackId="qty"
                fill="#34C759"
                radius={useHorizontalBars ? [0, 4, 4, 0] : [4, 4, 0, 0]}
                maxBarSize={38}
              />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>

      {noteDistribution.length > 0 && (
        <div className="mac-group rounded-xl p-4 sm:p-5">
          <div className="flex items-center justify-between gap-2 mb-3">
            <div className="flex items-center gap-1.5">
              <Tag aria-hidden="true" className="h-3.5 w-3.5 text-[var(--accent)]" strokeWidth={1.8} />
              <h2 className="text-[13px] font-semibold text-[var(--ink)]">
                Sub-Note Breakdown
              </h2>
            </div>
            <span className="text-xs font-mono text-[var(--ink-muted)] tabular-nums">
              <AnimatedBlurNumber value={totalNotedAll} suffix="noted" />
            </span>
          </div>

          <div className="divide-y divide-[var(--hairline)]">
            {noteDistribution.map((entry) => {
              const pct =
                totalNotedAll > 0
                  ? Math.round((entry.quantity / totalNotedAll) * 100)
                  : 0;
              return (
                <div key={entry.note} className="py-2.5 first:pt-0 last:pb-0">
                  <div className="flex items-center justify-between gap-2 text-xs mb-1.5">
                    <span className="font-medium text-[var(--ink)] truncate">
                      {entry.note}
                    </span>
                    <span className="font-mono text-[var(--ink-secondary)] tabular-nums shrink-0">
                      {entry.quantity} ({pct}%)
                    </span>
                  </div>
                  <div className="h-1.5 w-full rounded-full bg-[var(--surface-subtle)] overflow-hidden">
                    <div
                      className="h-full rounded-full bg-[var(--accent)] transition-[width] duration-300"
                      style={{ width: `${Math.max(4, pct)}%` }}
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

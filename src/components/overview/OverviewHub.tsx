"use client";

import React, { useMemo, useState } from "react";
import {
  ArrowLeft,
  BarChart3,
  Clock,
  Columns3,
  FileSpreadsheet,
  FileText,
  List,
  Printer,
  Search,
  Table2,
} from "lucide-react";
import {
  type OverviewMode,
  type ProductItem,
  type TransferSession,
  getItemTotal,
  getSubTotal,
} from "@/lib/types";
import { formatDateTime, getTransferTypeBadgeStyle, getTransferTypeLabel } from "@/lib/utils";
import { LiquidButton } from "@/components/ui/LiquidButton";
import { LiquidSegmentedControl } from "@/components/ui/LiquidSegmentedControl";
import { AnimatedBlurNumber } from "@/components/ui/AnimatedBlurNumber";
import { GraphView } from "./GraphView";
import { SheetView } from "./SheetView";
import { ListView } from "./ListView";

interface OverviewHubProps {
  activeSession: TransferSession | null;
  allSessions: TransferSession[];
  onBackToCounting: () => void;
  onExportExcel: (scope: "current" | "all") => void;
  onExportCSV: () => void;
  onPrint: () => void;
}

export function OverviewHub({
  activeSession,
  allSessions,
  onBackToCounting,
  onExportExcel,
  onExportCSV,
  onPrint,
}: OverviewHubProps) {
  const [viewMode, setViewMode] = useState<OverviewMode>("sheet");
  const [scope, setScope] = useState<"current" | "all">("current");
  const [query, setQuery] = useState("");

  const sessionNameById = useMemo(() => {
    const map = new Map<string, string>();
    for (const s of allSessions) map.set(s.id, s.title);
    return map;
  }, [allSessions]);

  const scopedItems: ProductItem[] = useMemo(() => {
    const raw =
      scope === "current"
        ? activeSession?.items ?? []
        : allSessions.flatMap((s) => s.items);

    const q = query.trim().toLowerCase();
    if (!q) return raw;
    return raw.filter(
      (item) =>
        item.name.toLowerCase().includes(q) ||
        (item.sku && item.sku.toLowerCase().includes(q)) ||
        item.subItems.some((sub) => sub.note.toLowerCase().includes(q))
    );
  }, [scope, activeSession, allSessions, query]);

  const stats = useMemo(() => {
    let totalUnits = 0;
    let notedUnits = 0;
    for (const item of scopedItems) {
      totalUnits += getItemTotal(item);
      notedUnits += getSubTotal(item);
    }
    return { totalUnits, notedUnits };
  }, [scopedItems]);

  const badge = activeSession ? getTransferTypeBadgeStyle(activeSession.type) : null;

  return (
    <div className="space-y-5">
      {/* Clean macOS Header directly on canvas */}
      <section className="space-y-4 pb-4 border-b border-[var(--hairline)]">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
          <div className="flex items-start sm:items-center gap-3 min-w-0">
            <LiquidButton
              variant="glass"
              size="icon"
              onClick={onBackToCounting}
              aria-label="Back to counting workspace"
              className="shrink-0"
            >
              <ArrowLeft aria-hidden="true" className="h-4 w-4" strokeWidth={1.85} />
            </LiquidButton>

            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <h1 className="text-[20px] sm:text-[24px] font-semibold tracking-[-0.03em] text-[var(--ink)] leading-tight truncate">
                  {scope === "current"
                    ? activeSession?.title ?? "Overview"
                    : "All Saved Transfers"}
                </h1>
              </div>

              <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-xs text-[var(--ink-muted)] mt-1">
                {scope === "current" && activeSession && badge ? (
                  <>
                    <span className="inline-flex items-center gap-1.5 font-medium text-[var(--ink-secondary)]">
                      <span aria-hidden="true" className={`h-2 w-2 rounded-full ${badge.dot}`} />
                      {getTransferTypeLabel(activeSession.type)}
                    </span>
                    <span aria-hidden="true" className="opacity-40">·</span>
                    <span className="inline-flex items-center gap-1 font-mono tabular-nums">
                      <Clock aria-hidden="true" className="h-3 w-3 opacity-70" />
                      {formatDateTime(activeSession.createdAt)}
                    </span>
                  </>
                ) : (
                  <span>{allSessions.length} saved transfer databases</span>
                )}
                <span aria-hidden="true" className="opacity-40">·</span>
                <span className="font-mono font-medium text-[var(--ink-secondary)] tabular-nums">
                  <AnimatedBlurNumber value={scopedItems.length} suffix="products" />
                </span>
                <span aria-hidden="true" className="opacity-40">·</span>
                <span className="font-mono font-semibold text-[var(--accent)] tabular-nums">
                  <AnimatedBlurNumber value={stats.totalUnits} suffix="total" />
                </span>
              </div>
            </div>
          </div>

          {/* Export & Print Cluster */}
          <div className="flex flex-wrap items-center gap-1.5">
            <LiquidButton variant="glass" size="sm" onClick={() => onExportExcel(scope)}>
              <FileSpreadsheet aria-hidden="true" className="h-3.5 w-3.5 text-emerald-600 dark:text-emerald-400" strokeWidth={1.8} />
              Excel
            </LiquidButton>
            {scope === "current" && activeSession && (
              <LiquidButton variant="glass" size="sm" onClick={onExportCSV}>
                <FileText aria-hidden="true" className="h-3.5 w-3.5 text-[var(--accent)]" strokeWidth={1.8} />
                CSV
              </LiquidButton>
            )}
            <LiquidButton variant="glass" size="sm" onClick={onPrint}>
              <Printer aria-hidden="true" className="h-3.5 w-3.5" strokeWidth={1.8} />
              Print
            </LiquidButton>
          </div>
        </div>

        {/* View Switcher + Scope + Filter Toolbar */}
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-2.5">
          <div className="overflow-x-auto pb-0.5 -mx-1 px-1">
            <LiquidSegmentedControl<OverviewMode>
              layoutId="overview-mode-pill"
              ariaLabel="Overview display mode"
              size="sm"
              value={viewMode}
              onChange={setViewMode}
              options={[
                {
                  value: "graph",
                  label: "Graph",
                  icon: <BarChart3 className="h-3.5 w-3.5" strokeWidth={1.8} />,
                },
                {
                  value: "sheet",
                  label: "Sheet",
                  icon: <Table2 className="h-3.5 w-3.5" strokeWidth={1.8} />,
                },
                {
                  value: "list_vertical",
                  label: "Vertical",
                  icon: <List className="h-3.5 w-3.5" strokeWidth={1.8} />,
                },
                {
                  value: "list_horizontal",
                  label: "Horizontal",
                  icon: <Columns3 className="h-3.5 w-3.5" strokeWidth={1.8} />,
                },
              ]}
            />
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <LiquidSegmentedControl<"current" | "all">
              layoutId="overview-scope-pill"
              ariaLabel="Overview data scope"
              size="sm"
              value={scope}
              onChange={setScope}
              options={[
                { value: "current", label: "Current" },
                { value: "all", label: "All DBs", badge: allSessions.length },
              ]}
            />

            <div className="relative flex-1 sm:flex-none">
              <Search
                aria-hidden="true"
                className="pointer-events-none absolute left-2.5 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-[var(--ink-muted)]"
              />
              <input
                type="search"
                aria-label="Search products or notes"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search…"
                className="mac-input h-8 w-full sm:w-44 pl-8 pr-2.5 rounded-lg text-base sm:text-xs"
              />
            </div>
          </div>
        </div>
      </section>

      {/* Active View Body */}
      {viewMode === "graph" && <GraphView items={scopedItems} />}
      {viewMode === "sheet" && (
        <SheetView
          items={scopedItems}
          showSessionColumn={scope === "all"}
          sessionNameById={sessionNameById}
        />
      )}
      {viewMode === "list_vertical" && (
        <ListView
          items={scopedItems}
          orientation="vertical"
          sessionNameById={scope === "all" ? sessionNameById : undefined}
        />
      )}
      {viewMode === "list_horizontal" && (
        <ListView
          items={scopedItems}
          orientation="horizontal"
          sessionNameById={scope === "all" ? sessionNameById : undefined}
        />
      )}
    </div>
  );
}

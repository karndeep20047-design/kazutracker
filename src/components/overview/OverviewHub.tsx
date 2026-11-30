"use client";

import React, { useMemo, useState } from "react";
import {
  ArrowLeft,
  BarChart3,
  Clock,
  Columns3,
  Download,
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
    let subEntries = 0;
    for (const item of scopedItems) {
      totalUnits += getItemTotal(item);
      notedUnits += getSubTotal(item);
      subEntries += item.subItems.length;
    }
    return { totalUnits, notedUnits, subEntries };
  }, [scopedItems]);

  const badge = activeSession ? getTransferTypeBadgeStyle(activeSession.type) : null;

  return (
    <div className="space-y-4 sm:space-y-5">
      {/* Header Controls */}
      <section className="glass-panel rounded-3xl p-4 sm:p-5 space-y-4">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
          <div className="flex items-start sm:items-center gap-3 min-w-0">
            <LiquidButton
              variant="glass"
              size="icon"
              onClick={onBackToCounting}
              aria-label="Back to counting"
              className="shrink-0"
            >
              <ArrowLeft className="h-4 w-4" />
            </LiquidButton>

            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <h1 className="text-xl sm:text-2xl font-bold tracking-[-0.025em] text-[var(--ink)] truncate">
                  {scope === "current"
                    ? activeSession?.title ?? "Transfer Overview"
                    : "All Saved Transfers"}
                </h1>
                {scope === "current" && activeSession && badge && (
                  <span
                    className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-semibold border ${badge.bg} ${badge.text}`}
                  >
                    <span className={`h-1.5 w-1.5 rounded-full ${badge.dot}`} />
                    {getTransferTypeLabel(activeSession.type)}
                  </span>
                )}
              </div>

              <div className="flex flex-wrap items-center gap-3 text-xs text-[var(--ink-muted)] mt-1">
                {scope === "current" && activeSession ? (
                  <span className="inline-flex items-center gap-1.5 font-mono tabular-nums">
                    <Clock className="h-3.5 w-3.5" />
                    {formatDateTime(activeSession.createdAt)}
                  </span>
                ) : (
                  <span>{allSessions.length} saved transfer databases</span>
                )}
                <span>·</span>
                <span className="font-mono font-semibold text-[var(--ink-secondary)] tabular-nums">
                  <AnimatedBlurNumber value={scopedItems.length} suffix="products" />
                </span>
                <span>·</span>
                <span className="font-mono font-semibold text-[var(--accent)] tabular-nums">
                  <AnimatedBlurNumber value={stats.totalUnits} suffix="total units" />
                </span>
              </div>
            </div>
          </div>

          {/* Export & Print Actions */}
          <div className="flex flex-wrap items-center gap-2">
            <LiquidButton
              variant="glass"
              size="sm"
              onClick={() => onExportExcel(scope)}
            >
              <FileSpreadsheet className="h-3.5 w-3.5 text-emerald-600 dark:text-emerald-400" />
              Excel (.xlsx)
            </LiquidButton>
            {scope === "current" && activeSession && (
              <LiquidButton variant="glass" size="sm" onClick={onExportCSV}>
                <FileText className="h-3.5 w-3.5 text-sky-600 dark:text-sky-400" />
                CSV
              </LiquidButton>
            )}
            <LiquidButton variant="glass" size="sm" onClick={onPrint}>
              <Printer className="h-3.5 w-3.5" />
              Print
            </LiquidButton>
          </div>
        </div>

        {/* View Switcher & Scope & Search */}
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-3 pt-3 border-t border-[var(--hairline)]">
          <div className="overflow-x-auto pb-0.5 -mx-1 px-1">
            <LiquidSegmentedControl<OverviewMode>
              layoutId="overview-mode-pill"
              size="sm"
              value={viewMode}
              onChange={setViewMode}
              options={[
                {
                  value: "graph",
                  label: "Graph",
                  icon: <BarChart3 className="h-3.5 w-3.5" />,
                },
                {
                  value: "sheet",
                  label: "Sheet",
                  icon: <Table2 className="h-3.5 w-3.5" />,
                },
                {
                  value: "list_vertical",
                  label: "Vertical",
                  icon: <List className="h-3.5 w-3.5" />,
                },
                {
                  value: "list_horizontal",
                  label: "Horizontal",
                  icon: <Columns3 className="h-3.5 w-3.5" />,
                },
              ]}
            />
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <LiquidSegmentedControl<"current" | "all">
              layoutId="overview-scope-pill"
              size="sm"
              value={scope}
              onChange={setScope}
              options={[
                { value: "current", label: "This Transfer" },
                { value: "all", label: "All DBs", badge: allSessions.length },
              ]}
            />

            <div className="relative flex-1 sm:flex-none">
              <Search className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-[var(--ink-muted)]" />
              <input
                type="search"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search products or notes…"
                className="h-9 w-full sm:w-48 pl-8 pr-3 rounded-xl bg-white/75 dark:bg-slate-900/65 border border-[var(--hairline)] focus:border-[var(--accent)] text-base sm:text-xs text-[var(--ink)] placeholder:text-[var(--ink-muted)] outline-none"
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

      {/* Subtle footer helper */}
      <div className="flex items-center justify-between text-xs text-[var(--ink-muted)] px-1">
        <span>All counts and sub-notes auto-save continuously.</span>
        <button
          type="button"
          onClick={() => onExportExcel(scope)}
          className="inline-flex items-center gap-1 text-[var(--accent)] hover:underline cursor-pointer font-medium"
        >
          <Download className="h-3 w-3" />
          Download Excel copy
        </button>
      </div>
    </div>
  );
}

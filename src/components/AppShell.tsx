"use client";

import React, { useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { toast } from "sonner";
import {
  Boxes,
  ChevronRight,
  FolderKanban,
  Layers,
  LayoutGrid,
  Moon,
  Plus,
  Settings,
  Sun,
  X,
} from "lucide-react";
import {
  type AppScreen,
  getSessionTotalQuantity,
} from "@/lib/types";
import { useInventoryStore } from "@/hooks/useInventoryStore";
import {
  exportAllSessionsToExcel,
  exportSessionToCSV,
  exportSessionToExcel,
} from "@/lib/export";
import {
  formatShortDate,
  getInitials,
  getTransferTypeBadgeStyle,
} from "@/lib/utils";
import { LiquidButton } from "@/components/ui/LiquidButton";
import { CountingWorkspace } from "@/components/workspace/CountingWorkspace";
import { OverviewHub } from "@/components/overview/OverviewHub";
import { SettingsView } from "@/components/settings/SettingsView";
import { NewSessionModal } from "@/components/modals/NewSessionModal";
import { PrintableReport } from "@/components/print/PrintableReport";

export function AppShell() {
  const store = useInventoryStore();
  const [screen, setScreen] = useState<AppScreen>("workspace");
  const [newSessionOpen, setNewSessionOpen] = useState(false);
  const [mobileDrawerOpen, setMobileDrawerOpen] = useState(false);

  const handleToggleTheme = () => {
    const next = store.profile.theme === "dark" ? "light" : "dark";
    store.updateProfile({ theme: next });
  };

  const handleExportExcel = (scope: "current" | "all" = "current") => {
    if (scope === "all") {
      exportAllSessionsToExcel(store.sessions, store.profile);
      toast.success("Exported all transfer databases to Excel");
      return;
    }
    if (!store.activeSession) {
      toast.error("No active transfer to export");
      return;
    }
    exportSessionToExcel(store.activeSession, store.profile);
    toast.success(`Exported "${store.activeSession.title}" to Excel`);
  };

  const handleExportCSV = () => {
    if (!store.activeSession) return;
    exportSessionToCSV(store.activeSession);
    toast.success(`Exported "${store.activeSession.title}" to CSV`);
  };

  const handlePrint = () => {
    if (!store.activeSession) {
      toast.error("No active transfer to print");
      return;
    }
    window.print();
  };

  const selectSession = (id: string) => {
    store.setActiveSessionId(id);
    if (screen === "settings") setScreen("workspace");
    setMobileDrawerOpen(false);
  };

  return (
    <>
      <div className="no-print min-h-[100dvh] flex flex-col lg:flex-row">
        {/* Desktop Translucent Sidebar */}
        <aside className="hidden lg:flex lg:flex-col lg:w-[280px] xl:w-[296px] shrink-0 p-4 pr-2 sticky top-0 h-[100dvh]">
          <div className="glass-panel rounded-[28px] flex flex-col h-full overflow-hidden">
            {/* Brand + Quick Theme */}
            <div className="p-4 pb-3 flex items-center justify-between border-b border-[var(--hairline)]">
              <button
                type="button"
                onClick={() => setScreen("workspace")}
                className="flex items-center gap-2.5 cursor-pointer text-left"
              >
                <div className="h-9 w-9 rounded-xl bg-gradient-to-br from-[#0A84FF] to-[#0055D4] text-white flex items-center justify-center shadow-sm">
                  <Boxes className="h-5 w-5" />
                </div>
                <div>
                  <div className="text-[15px] font-bold tracking-[-0.02em] text-[var(--ink)] leading-tight">
                    StockFlow
                  </div>
                  <div className="text-[11px] text-[var(--ink-muted)] leading-tight">
                    Inventory Transfers
                  </div>
                </div>
              </button>

              <LiquidButton
                variant="subtle"
                size="icon"
                onClick={handleToggleTheme}
                aria-label="Toggle color theme"
                className="h-8 w-8 rounded-xl"
              >
                {store.profile.theme === "dark" ? (
                  <Sun className="h-4 w-4" />
                ) : (
                  <Moon className="h-4 w-4" />
                )}
              </LiquidButton>
            </div>

            {/* Primary Navigation */}
            <div className="p-3 space-y-1">
              {[
                {
                  id: "workspace" as AppScreen,
                  label: "Count Workspace",
                  icon: <Layers className="h-4 w-4" />,
                },
                {
                  id: "overview" as AppScreen,
                  label: "View All & Charts",
                  icon: <LayoutGrid className="h-4 w-4" />,
                },
                {
                  id: "settings" as AppScreen,
                  label: "Settings & Profile",
                  icon: <Settings className="h-4 w-4" />,
                },
              ].map((nav) => {
                const active = screen === nav.id;
                return (
                  <button
                    key={nav.id}
                    type="button"
                    onClick={() => setScreen(nav.id)}
                    className={`relative w-full flex items-center gap-2.5 px-3 py-2.5 rounded-xl text-[13px] font-medium transition-colors cursor-pointer ${
                      active
                        ? "text-[var(--ink)]"
                        : "text-[var(--ink-secondary)] hover:text-[var(--ink)] hover:bg-slate-900/[0.035] dark:hover:bg-white/[0.05]"
                    }`}
                  >
                    {active && (
                      <motion.span
                        layoutId="desktop-nav-pill"
                        transition={{ type: "spring", stiffness: 420, damping: 32 }}
                        className="liquid-pill absolute inset-0 rounded-xl -z-10"
                      />
                    )}
                    <span className={active ? "text-[var(--accent)]" : "opacity-75"}>
                      {nav.icon}
                    </span>
                    <span>{nav.label}</span>
                  </button>
                );
              })}
            </div>

            {/* Saved Transfers Section */}
            <div className="px-3 pt-2 pb-2 flex items-center justify-between">
              <span className="text-[11px] font-semibold uppercase tracking-wider text-[var(--ink-muted)] px-1">
                Saved Transfers ({store.sessions.length})
              </span>
              <LiquidButton
                variant="glass"
                size="xs"
                onClick={() => setNewSessionOpen(true)}
                className="h-7 px-2.5"
              >
                <Plus className="h-3.5 w-3.5 text-[var(--accent)]" />
                New
              </LiquidButton>
            </div>

            <div className="flex-1 overflow-y-auto overscroll-contain px-3 pb-3 space-y-1.5">
              {store.sessions.map((ses) => {
                const isSelected = ses.id === store.activeSessionId;
                const dot = getTransferTypeBadgeStyle(ses.type).dot;
                const total = getSessionTotalQuantity(ses);

                return (
                  <button
                    key={ses.id}
                    type="button"
                    onClick={() => selectSession(ses.id)}
                    className={`w-full text-left p-2.5 rounded-2xl transition-all duration-150 cursor-pointer border active:scale-[0.985] ${
                      isSelected
                        ? "bg-white/85 dark:bg-white/[0.11] border-white/90 dark:border-white/20 shadow-sm"
                        : "bg-transparent border-transparent hover:bg-slate-900/[0.035] dark:hover:bg-white/[0.05]"
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="inline-flex items-center gap-2 min-w-0">
                        <span className={`h-2 w-2 rounded-full shrink-0 ${dot}`} />
                        <span className="text-[13px] font-semibold text-[var(--ink)] truncate">
                          {ses.title}
                        </span>
                      </span>
                      <span className="font-mono text-xs font-semibold text-[var(--ink-secondary)] tabular-nums shrink-0">
                        {total}
                      </span>
                    </div>
                    <div className="flex items-center justify-between text-[11px] text-[var(--ink-muted)] mt-1 pl-4">
                      <span className="truncate">{formatShortDate(ses.createdAt)}</span>
                      <span className="shrink-0">
                        {ses.items.length} {ses.items.length === 1 ? "item" : "items"}
                      </span>
                    </div>
                  </button>
                );
              })}
            </div>

            {/* Profile Footer */}
            <button
              type="button"
              onClick={() => setScreen("settings")}
              className="m-3 mt-1 p-2.5 rounded-2xl bg-slate-900/[0.03] dark:bg-white/[0.04] hover:bg-slate-900/[0.06] dark:hover:bg-white/[0.08] border border-[var(--hairline)] flex items-center gap-2.5 transition-colors cursor-pointer text-left"
            >
              <div
                className="h-8 w-8 rounded-xl flex items-center justify-center text-white text-xs font-bold shrink-0"
                style={{ backgroundColor: store.profile.avatarColor }}
              >
                {getInitials(store.profile.fullName)}
              </div>
              <div className="min-w-0 flex-1">
                <div className="text-xs font-semibold text-[var(--ink)] truncate">
                  {store.profile.fullName}
                </div>
                <div className="text-[11px] text-[var(--ink-muted)] truncate">
                  {store.profile.companyName}
                </div>
              </div>
              <ChevronRight className="h-3.5 w-3.5 text-[var(--ink-muted)] shrink-0" />
            </button>
          </div>
        </aside>

        {/* Mobile Top Floating Glass Header */}
        <header className="lg:hidden sticky top-0 z-30 px-3 pt-[calc(0.65rem+env(safe-area-inset-top,0px))] pb-2">
          <div className="glass-panel rounded-2xl px-3 py-2 flex items-center justify-between gap-2">
            <button
              type="button"
              onClick={() => setMobileDrawerOpen(true)}
              className="flex items-center gap-2.5 min-w-0 cursor-pointer"
            >
              <div className="h-8 w-8 rounded-xl bg-gradient-to-br from-[#0A84FF] to-[#0055D4] text-white flex items-center justify-center shrink-0">
                <Boxes className="h-4 w-4" />
              </div>
              <div className="min-w-0 text-left">
                <div className="text-[13px] font-bold text-[var(--ink)] truncate leading-tight">
                  {store.activeSession?.title ?? "StockFlow"}
                </div>
                <div className="text-[11px] text-[var(--ink-muted)] leading-tight">
                  Tap to switch transfer ({store.sessions.length})
                </div>
              </div>
            </button>

            <div className="flex items-center gap-1.5 shrink-0">
              <LiquidButton
                variant="subtle"
                size="icon"
                onClick={handleToggleTheme}
                aria-label="Toggle color theme"
                className="h-8 w-8"
              >
                {store.profile.theme === "dark" ? (
                  <Sun className="h-4 w-4" />
                ) : (
                  <Moon className="h-4 w-4" />
                )}
              </LiquidButton>
              <LiquidButton
                variant="primary"
                size="xs"
                onClick={() => setNewSessionOpen(true)}
                className="h-8 px-3 rounded-xl"
              >
                <Plus className="h-3.5 w-3.5" />
                New
              </LiquidButton>
            </div>
          </div>
        </header>

        {/* Main Content Canvas */}
        <main className="flex-1 min-w-0 px-3 sm:px-5 lg:px-6 pt-2 lg:pt-5 pb-28 lg:pb-10">
          <div className="max-w-5xl mx-auto">
            {!store.hydrated ? (
              <div className="space-y-4 animate-pulse">
                <div className="glass-panel rounded-3xl h-32" />
                <div className="glass-panel rounded-3xl h-20" />
                <div className="glass-panel rounded-2xl h-24" />
              </div>
            ) : (
              <>
                {screen === "workspace" && (
                  <CountingWorkspace
                    session={store.activeSession}
                    dbMode={store.dbMode}
                    saveState={store.saveState}
                    defaultUnit={store.profile.defaultUnit}
                    knownProductNames={store.knownProductNames}
                    knownNotes={store.knownNotes}
                    onCreateSession={() => setNewSessionOpen(true)}
                    onUpdateSessionMeta={store.updateSessionMeta}
                    onDeleteSession={store.deleteSession}
                    onAddProduct={store.addProduct}
                    onUpdateProductTotal={store.updateProductTotal}
                    onUpdateProductMeta={store.updateProductMeta}
                    onDeleteProduct={store.deleteProduct}
                    onAddSubItem={store.addSubItem}
                    onUpdateSubItem={store.updateSubItem}
                    onDeleteSubItem={store.deleteSubItem}
                    onViewAll={() => setScreen("overview")}
                    onExportExcel={() => handleExportExcel("current")}
                    onPrint={handlePrint}
                  />
                )}

                {screen === "overview" && (
                  <OverviewHub
                    activeSession={store.activeSession}
                    allSessions={store.sessions}
                    onBackToCounting={() => setScreen("workspace")}
                    onExportExcel={handleExportExcel}
                    onExportCSV={handleExportCSV}
                    onPrint={handlePrint}
                  />
                )}

                {screen === "settings" && (
                  <SettingsView
                    profile={store.profile}
                    dbMode={store.dbMode}
                    sessions={store.sessions}
                    onUpdateProfile={store.updateProfile}
                    onExportAllExcel={() => handleExportExcel("all")}
                    onImportBackup={store.importBackup}
                  />
                )}
              </>
            )}
          </div>
        </main>

        {/* Mobile Floating Liquid Glass Bottom Tab Bar */}
        <nav
          aria-label="Primary mobile navigation"
          className="lg:hidden fixed bottom-0 inset-x-0 z-30 px-3 pb-[calc(0.6rem+env(safe-area-inset-bottom,0px))] pt-2 pointer-events-none"
        >
          <div className="glass-panel pointer-events-auto rounded-2xl p-1.5 max-w-md mx-auto grid grid-cols-4 gap-1">
            {[
              {
                id: "workspace",
                label: "Count",
                icon: <Layers className="h-4 w-4" />,
                active: screen === "workspace",
                onClick: () => setScreen("workspace"),
              },
              {
                id: "overview",
                label: "View All",
                icon: <LayoutGrid className="h-4 w-4" />,
                active: screen === "overview",
                onClick: () => setScreen("overview"),
              },
              {
                id: "transfers",
                label: "Transfers",
                icon: <FolderKanban className="h-4 w-4" />,
                active: mobileDrawerOpen,
                onClick: () => setMobileDrawerOpen(true),
              },
              {
                id: "settings",
                label: "Settings",
                icon: <Settings className="h-4 w-4" />,
                active: screen === "settings",
                onClick: () => setScreen("settings"),
              },
            ].map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={tab.onClick}
                className={`relative flex flex-col items-center justify-center gap-0.5 py-2 rounded-xl text-[11px] font-medium transition-colors cursor-pointer active:scale-[0.96] ${
                  tab.active
                    ? "text-[var(--accent)]"
                    : "text-[var(--ink-muted)]"
                }`}
              >
                {tab.active && (
                  <motion.span
                    layoutId="mobile-tab-pill"
                    transition={{ type: "spring", stiffness: 430, damping: 32 }}
                    className="liquid-pill absolute inset-0 rounded-xl -z-10"
                  />
                )}
                {tab.icon}
                <span>{tab.label}</span>
              </button>
            ))}
          </div>
        </nav>

        {/* Mobile Transfers Sheet Drawer */}
        <AnimatePresence>
          {mobileDrawerOpen && (
            <div className="lg:hidden fixed inset-0 z-50 flex items-end justify-center">
              <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                onClick={() => setMobileDrawerOpen(false)}
                className="fixed inset-0 bg-slate-950/40 backdrop-blur-[5px]"
              />
              <motion.div
                initial={{ y: "100%" }}
                animate={{ y: 0 }}
                exit={{ y: "100%" }}
                transition={{ type: "spring", stiffness: 380, damping: 34 }}
                className="relative z-10 w-full max-h-[78dvh] glass-panel rounded-t-[28px] p-4 pb-[calc(1rem+env(safe-area-inset-bottom,0px))] flex flex-col"
              >
                <div className="mx-auto mb-3 h-1 w-10 rounded-full bg-slate-900/15 dark:bg-white/20" />
                <div className="flex items-center justify-between mb-3">
                  <div>
                    <h2 className="text-base font-semibold text-[var(--ink)]">
                      Saved Transfers
                    </h2>
                    <p className="text-xs text-[var(--ink-muted)]">
                      Switch database or create a new Stock In
                    </p>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <LiquidButton
                      variant="primary"
                      size="xs"
                      onClick={() => {
                        setMobileDrawerOpen(false);
                        setNewSessionOpen(true);
                      }}
                    >
                      <Plus className="h-3.5 w-3.5" />
                      New
                    </LiquidButton>
                    <LiquidButton
                      variant="subtle"
                      size="icon"
                      onClick={() => setMobileDrawerOpen(false)}
                      aria-label="Close drawer"
                      className="h-8 w-8 rounded-full"
                    >
                      <X className="h-4 w-4" />
                    </LiquidButton>
                  </div>
                </div>

                <div className="overflow-y-auto overscroll-contain space-y-2 pr-0.5">
                  {store.sessions.map((ses) => {
                    const isSelected = ses.id === store.activeSessionId;
                    const dot = getTransferTypeBadgeStyle(ses.type).dot;
                    const total = getSessionTotalQuantity(ses);

                    return (
                      <button
                        key={ses.id}
                        type="button"
                        onClick={() => selectSession(ses.id)}
                        className={`w-full text-left p-3 rounded-2xl border transition-colors cursor-pointer ${
                          isSelected
                            ? "bg-white/85 dark:bg-white/[0.12] border-[var(--accent)]/40"
                            : "bg-slate-900/[0.025] dark:bg-white/[0.04] border-[var(--hairline)]"
                        }`}
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="inline-flex items-center gap-2 min-w-0">
                            <span className={`h-2 w-2 rounded-full shrink-0 ${dot}`} />
                            <span className="text-sm font-semibold text-[var(--ink)] truncate">
                              {ses.title}
                            </span>
                          </span>
                          <span className="font-mono text-sm font-bold text-[var(--accent)] tabular-nums">
                            {total}
                          </span>
                        </div>
                        <div className="flex items-center justify-between text-xs text-[var(--ink-muted)] mt-1 pl-4">
                          <span>{formatShortDate(ses.createdAt)}</span>
                          <span>{ses.items.length} products</span>
                        </div>
                      </button>
                    );
                  })}
                </div>
              </motion.div>
            </div>
          )}
        </AnimatePresence>

        {/* New Transfer Database Modal */}
        <NewSessionModal
          open={newSessionOpen}
          defaultType={store.profile.defaultTransferType}
          onClose={() => setNewSessionOpen(false)}
          onCreate={(payload) => {
            store.createSession(payload);
            setScreen("workspace");
          }}
        />
      </div>

      {/* Executive Print Layout */}
      <PrintableReport session={store.activeSession} profile={store.profile} />
    </>
  );
}

"use client";

import React, { useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { toast } from "sonner";
import {
  ChevronDown,
  ChevronRight,
  Cloud,
  FolderKanban,
  HardDrive,
  Layers,
  LayoutGrid,
  Moon,
  Plus,
  Settings,
  Sun,
  X,
} from "lucide-react";
import { type AppScreen, getSessionTotalQuantity } from "@/lib/types";
import type { BootstrapData } from "@/db/queries";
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

interface AppShellProps {
  initialData?: BootstrapData;
}

export function AppShell({ initialData }: AppShellProps) {
  const store = useInventoryStore(initialData);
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
    toast.success(`Exported “${store.activeSession.title}” to Excel`);
  };

  const handleExportCSV = () => {
    if (!store.activeSession) return;
    exportSessionToCSV(store.activeSession);
    toast.success(`Exported “${store.activeSession.title}” to CSV`);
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

  const saveLabel =
    store.saveState === "saving"
      ? "Saving…"
      : store.saveState === "error"
        ? "Saved locally"
        : store.dbMode === "neon"
          ? "Saved to Cloud"
          : "Saved locally";

  return (
    <>
      <div className="no-print min-h-[100dvh] flex flex-col lg:flex-row bg-[var(--surface-window)]">
        {/* Desktop Docked macOS Translucent Sidebar */}
        <aside
          aria-label="Workspace sidebar"
          className="hidden lg:flex lg:flex-col lg:w-[258px] xl:w-[272px] shrink-0 sticky top-0 h-[100dvh] mac-sidebar"
        >
          {/* Sidebar Header */}
          <div className="h-[52px] px-4 flex items-center justify-between border-b border-[var(--hairline)] shrink-0">
            <button
              type="button"
              onClick={() => setScreen("workspace")}
              className="flex items-center gap-2 cursor-pointer text-left rounded-md py-1"
            >
              <span
                aria-hidden="true"
                className="h-2.5 w-2.5 rounded-full bg-[var(--accent)] shrink-0"
              />
              <span className="text-[14px] font-semibold tracking-[-0.02em] text-[var(--ink)]">
                StockFlow
              </span>
            </button>

            <LiquidButton
              variant="subtle"
              size="icon"
              onClick={handleToggleTheme}
              aria-label={
                store.profile.theme === "dark"
                  ? "Switch to light mode"
                  : "Switch to dark mode"
              }
              className="h-7 w-7"
            >
              {store.profile.theme === "dark" ? (
                <Sun aria-hidden="true" className="h-3.5 w-3.5" strokeWidth={1.75} />
              ) : (
                <Moon aria-hidden="true" className="h-3.5 w-3.5" strokeWidth={1.75} />
              )}
            </LiquidButton>
          </div>

          {/* Primary Source-List Navigation */}
          <nav aria-label="Main navigation" className="px-2.5 pt-3 pb-2 space-y-0.5">
            {[
              {
                id: "workspace" as AppScreen,
                label: "Count",
                icon: <Layers aria-hidden="true" className="h-4 w-4" strokeWidth={1.75} />,
              },
              {
                id: "overview" as AppScreen,
                label: "View All",
                icon: <LayoutGrid aria-hidden="true" className="h-4 w-4" strokeWidth={1.75} />,
              },
              {
                id: "settings" as AppScreen,
                label: "Settings",
                icon: <Settings aria-hidden="true" className="h-4 w-4" strokeWidth={1.75} />,
              },
            ].map((nav) => {
              const active = screen === nav.id;
              return (
                <button
                  key={nav.id}
                  type="button"
                  aria-current={active ? "page" : undefined}
                  onClick={() => setScreen(nav.id)}
                  className={`w-full flex items-center gap-2.5 px-2.5 py-[7px] rounded-lg text-[13px] font-medium transition-[background-color,color] duration-150 cursor-pointer ${
                    active
                      ? "bg-black/[0.07] dark:bg-white/[0.11] text-[var(--ink)]"
                      : "text-[var(--ink-secondary)] hover:bg-[var(--surface-hover)] hover:text-[var(--ink)]"
                  }`}
                >
                  <span className={active ? "text-[var(--accent)]" : "text-[var(--ink-muted)]"}>
                    {nav.icon}
                  </span>
                  <span>{nav.label}</span>
                </button>
              );
            })}
          </nav>

          {/* Transfers Source List Header */}
          <div className="px-4 pt-4 pb-1.5 flex items-center justify-between">
            <span className="text-[11px] font-semibold tracking-[0.02em] text-[var(--ink-muted)]">
              Transfers
            </span>
            <LiquidButton
              variant="glass"
              size="xs"
              onClick={() => setNewSessionOpen(true)}
              className="h-6 px-2 text-[11px]"
            >
              <Plus aria-hidden="true" className="h-3 w-3 text-[var(--accent)]" strokeWidth={2.2} />
              New
            </LiquidButton>
          </div>

          {/* Saved Transfers List */}
          <div className="flex-1 overflow-y-auto overscroll-contain px-2.5 pb-3 space-y-0.5">
            {store.sessions.map((ses) => {
              const isSelected = ses.id === store.activeSessionId;
              const dot = getTransferTypeBadgeStyle(ses.type).dot;
              const total = getSessionTotalQuantity(ses);

              return (
                <button
                  key={ses.id}
                  type="button"
                  onClick={() => selectSession(ses.id)}
                  className={`w-full text-left px-2.5 py-2 rounded-lg transition-[background-color,color] duration-150 cursor-pointer ${
                    isSelected
                      ? "bg-[var(--accent)]/12 text-[var(--ink)]"
                      : "text-[var(--ink-secondary)] hover:bg-[var(--surface-hover)]"
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="inline-flex items-center gap-2 min-w-0">
                      <span
                        aria-hidden="true"
                        className={`h-[7px] w-[7px] rounded-full shrink-0 ${dot}`}
                      />
                      <span
                        className={`text-[13px] truncate ${
                          isSelected ? "font-semibold text-[var(--ink)]" : "font-medium text-[var(--ink)]"
                        }`}
                      >
                        {ses.title}
                      </span>
                    </span>
                    <span
                      className={`font-mono text-xs tabular-nums shrink-0 ${
                        isSelected
                          ? "font-semibold text-[var(--accent)]"
                          : "text-[var(--ink-muted)]"
                      }`}
                    >
                      {total}
                    </span>
                  </div>
                  <div className="flex items-center justify-between text-[11px] text-[var(--ink-muted)] mt-0.5 pl-[15px]">
                    <span className="truncate">{formatShortDate(ses.createdAt)}</span>
                    <span className="shrink-0 tabular-nums">
                      {ses.items.length} {ses.items.length === 1 ? "item" : "items"}
                    </span>
                  </div>
                </button>
              );
            })}
          </div>

          {/* Sidebar Footer: Profile + Sync Status */}
          <div className="p-2.5 border-t border-[var(--hairline)] shrink-0">
            <button
              type="button"
              onClick={() => setScreen("settings")}
              className="w-full px-2 py-1.5 rounded-lg hover:bg-[var(--surface-hover)] flex items-center gap-2.5 transition-colors cursor-pointer text-left"
            >
              <div
                aria-hidden="true"
                className="h-7 w-7 rounded-full flex items-center justify-center text-white text-[11px] font-semibold shrink-0"
                style={{ backgroundColor: store.profile.avatarColor }}
              >
                {getInitials(store.profile.fullName)}
              </div>
              <div className="min-w-0 flex-1">
                <div className="text-[12px] font-medium text-[var(--ink)] truncate leading-tight">
                  {store.profile.fullName}
                </div>
                <div className="text-[11px] text-[var(--ink-muted)] truncate leading-tight mt-0.5">
                  {store.profile.companyName}
                </div>
              </div>
              <ChevronRight aria-hidden="true" className="h-3.5 w-3.5 text-[var(--ink-muted)] shrink-0" />
            </button>
          </div>
        </aside>

        {/* Main Window Pane */}
        <div className="flex-1 min-w-0 flex flex-col min-h-[100dvh]">
          {/* Desktop Sticky Unified macOS Toolbar */}
          <header className="hidden lg:flex sticky top-0 z-20 h-[52px] px-6 items-center justify-between gap-4 mac-toolbar shrink-0">
            <div className="flex items-center gap-3 min-w-0">
              <span className="text-[13px] font-semibold text-[var(--ink)] truncate">
                {screen === "workspace"
                  ? store.activeSession?.title ?? "Count"
                  : screen === "overview"
                    ? "View All & Reports"
                    : "Settings & Profile"}
              </span>
              <span
                aria-live="polite"
                className="inline-flex items-center gap-1.5 text-[11px] font-medium text-[var(--ink-muted)] shrink-0"
              >
                {store.dbMode === "neon" ? (
                  <Cloud aria-hidden="true" className="h-3 w-3 text-emerald-500" />
                ) : (
                  <HardDrive aria-hidden="true" className="h-3 w-3 text-[var(--ink-muted)]" />
                )}
                {saveLabel}
              </span>
            </div>

            <div className="flex items-center gap-2 shrink-0">
              <LiquidButton
                variant="glass"
                size="sm"
                onClick={() => setNewSessionOpen(true)}
              >
                <Plus aria-hidden="true" className="h-3.5 w-3.5 text-[var(--accent)]" />
                New Transfer
              </LiquidButton>
            </div>
          </header>

          {/* Mobile Sticky iOS Translucent Navigation Bar */}
          <header className="lg:hidden sticky top-0 z-30 mac-toolbar pt-[env(safe-area-inset-top,0px)]">
            <div className="h-14 px-3.5 flex items-center justify-between gap-2">
              <button
                type="button"
                onClick={() => setMobileDrawerOpen(true)}
                aria-label="Switch saved transfer"
                className="flex items-center gap-1.5 min-w-0 py-1.5 pr-2 rounded-lg active:bg-[var(--surface-hover)] cursor-pointer text-left"
              >
                <span
                  aria-hidden="true"
                  className="h-2 w-2 rounded-full bg-[var(--accent)] shrink-0"
                />
                <span className="text-[15px] font-semibold tracking-[-0.02em] text-[var(--ink)] truncate">
                  {store.activeSession?.title ?? "StockFlow"}
                </span>
                <ChevronDown
                  aria-hidden="true"
                  className="h-4 w-4 text-[var(--ink-muted)] shrink-0"
                />
              </button>

              <div className="flex items-center gap-1.5 shrink-0">
                <LiquidButton
                  variant="subtle"
                  size="icon"
                  onClick={handleToggleTheme}
                  aria-label="Toggle color theme"
                  className="h-10 w-10"
                >
                  {store.profile.theme === "dark" ? (
                    <Sun aria-hidden="true" className="h-4 w-4" strokeWidth={1.75} />
                  ) : (
                    <Moon aria-hidden="true" className="h-4 w-4" strokeWidth={1.75} />
                  )}
                </LiquidButton>
                <LiquidButton
                  variant="primary"
                  size="sm"
                  onClick={() => setNewSessionOpen(true)}
                  className="h-10 px-3.5"
                >
                  <Plus aria-hidden="true" className="h-4 w-4" />
                  New
                </LiquidButton>
              </div>
            </div>
          </header>

          {/* Main Content Area */}
          <main
            id="main-content"
            className="flex-1 min-w-0 px-4 sm:px-6 lg:px-8 pt-5 pb-28 lg:pb-12"
          >
            <div className="max-w-[920px] mx-auto">
              {!store.hydrated ? (
                <div className="space-y-4 animate-pulse" aria-busy="true" aria-label="Loading workspace">
                  <div className="h-14 rounded-xl bg-[var(--surface-subtle)]" />
                  <div className="h-12 rounded-xl bg-[var(--surface-subtle)]" />
                  <div className="h-48 rounded-xl bg-[var(--surface-subtle)]" />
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
        </div>

        {/* Mobile Native iOS Bottom Tab Bar */}
        <nav
          aria-label="Mobile navigation"
          className="lg:hidden fixed bottom-0 inset-x-0 z-30 border-t border-[var(--hairline)] bg-[var(--surface-toolbar)] backdrop-blur-2xl pb-[env(safe-area-inset-bottom,0px)]"
        >
          <div className="grid grid-cols-4 max-w-lg mx-auto">
            {[
              {
                id: "workspace",
                label: "Count",
                icon: <Layers aria-hidden="true" className="h-[19px] w-[19px]" strokeWidth={1.8} />,
                active: screen === "workspace" && !mobileDrawerOpen,
                onClick: () => {
                  setMobileDrawerOpen(false);
                  setScreen("workspace");
                },
              },
              {
                id: "overview",
                label: "View All",
                icon: <LayoutGrid aria-hidden="true" className="h-[19px] w-[19px]" strokeWidth={1.8} />,
                active: screen === "overview" && !mobileDrawerOpen,
                onClick: () => {
                  setMobileDrawerOpen(false);
                  setScreen("overview");
                },
              },
              {
                id: "transfers",
                label: "Transfers",
                icon: <FolderKanban aria-hidden="true" className="h-[19px] w-[19px]" strokeWidth={1.8} />,
                active: mobileDrawerOpen,
                onClick: () => setMobileDrawerOpen(true),
              },
              {
                id: "settings",
                label: "Settings",
                icon: <Settings aria-hidden="true" className="h-[19px] w-[19px]" strokeWidth={1.8} />,
                active: screen === "settings" && !mobileDrawerOpen,
                onClick: () => {
                  setMobileDrawerOpen(false);
                  setScreen("settings");
                },
              },
            ].map((tab) => (
              <button
                key={tab.id}
                type="button"
                aria-current={tab.active ? "page" : undefined}
                onClick={tab.onClick}
                className={`min-h-[54px] flex flex-col items-center justify-center gap-0.5 text-[11px] font-medium transition-colors cursor-pointer active:opacity-70 ${
                  tab.active ? "text-[var(--accent)]" : "text-[var(--ink-muted)]"
                }`}
              >
                {tab.icon}
                <span>{tab.label}</span>
              </button>
            ))}
          </div>
        </nav>

        {/* Mobile Transfers Bottom Sheet */}
        <AnimatePresence>
          {mobileDrawerOpen && (
            <div
              className="lg:hidden fixed inset-0 z-50 flex items-end justify-center"
              role="dialog"
              aria-modal="true"
              aria-labelledby="mobile-transfers-title"
            >
              <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                transition={{ duration: 0.18 }}
                onClick={() => setMobileDrawerOpen(false)}
                className="fixed inset-0 bg-black/35 backdrop-blur-[4px]"
              />
              <motion.div
                initial={{ y: "100%" }}
                animate={{ y: 0 }}
                exit={{ y: "100%" }}
                transition={{ type: "spring", stiffness: 400, damping: 36 }}
                className="relative z-10 w-full max-h-[80dvh] mac-sheet rounded-t-2xl p-4 pb-[calc(1rem+env(safe-area-inset-bottom,0px))] flex flex-col"
              >
                <div className="mx-auto mb-3 h-1 w-9 rounded-full bg-black/15 dark:bg-white/20" />
                <div className="flex items-center justify-between pb-3 border-b border-[var(--hairline)]">
                  <div>
                    <h2
                      id="mobile-transfers-title"
                      className="text-[15px] font-semibold text-[var(--ink)]"
                    >
                      Transfers ({store.sessions.length})
                    </h2>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <LiquidButton
                      variant="primary"
                      size="sm"
                      onClick={() => {
                        setMobileDrawerOpen(false);
                        setNewSessionOpen(true);
                      }}
                    >
                      <Plus aria-hidden="true" className="h-3.5 w-3.5" />
                      New
                    </LiquidButton>
                    <LiquidButton
                      variant="subtle"
                      size="icon"
                      onClick={() => setMobileDrawerOpen(false)}
                      aria-label="Close transfers list"
                    >
                      <X aria-hidden="true" className="h-4 w-4" />
                    </LiquidButton>
                  </div>
                </div>

                <div className="overflow-y-auto overscroll-contain divide-y divide-[var(--hairline)] pt-1">
                  {store.sessions.map((ses) => {
                    const isSelected = ses.id === store.activeSessionId;
                    const dot = getTransferTypeBadgeStyle(ses.type).dot;
                    const total = getSessionTotalQuantity(ses);

                    return (
                      <button
                        key={ses.id}
                        type="button"
                        onClick={() => selectSession(ses.id)}
                        className={`w-full text-left py-3 px-2 flex items-center justify-between gap-3 transition-colors cursor-pointer ${
                          isSelected ? "text-[var(--accent)]" : "text-[var(--ink)]"
                        }`}
                      >
                        <div className="min-w-0 flex-1">
                          <div className="flex items-center gap-2">
                            <span
                              aria-hidden="true"
                              className={`h-2 w-2 rounded-full shrink-0 ${dot}`}
                            />
                            <span className="text-[14px] font-medium truncate">
                              {ses.title}
                            </span>
                          </div>
                          <div className="text-xs text-[var(--ink-muted)] mt-0.5 pl-4">
                            {formatShortDate(ses.createdAt)} · {ses.items.length} products
                          </div>
                        </div>
                        <span className="font-mono text-sm font-semibold tabular-nums shrink-0">
                          {total}
                        </span>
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

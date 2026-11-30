"use client";

import React, { useRef } from "react";
import { toast } from "sonner";
import {
  Cloud,
  Database,
  Download,
  FileSpreadsheet,
  HardDrive,
  Monitor,
  Moon,
  Sun,
  Upload,
  User,
} from "lucide-react";
import type { TransferSession, TransferType, UserProfile } from "@/lib/types";
import type { DbMode } from "@/hooks/useInventoryStore";
import { getInitials } from "@/lib/utils";
import { LiquidButton } from "@/components/ui/LiquidButton";
import { LiquidSegmentedControl } from "@/components/ui/LiquidSegmentedControl";

const AVATAR_COLORS = [
  "#0A84FF",
  "#10B981",
  "#6366F1",
  "#F59E0B",
  "#EC4899",
  "#0EA5E9",
  "#14B8A6",
  "#334155",
];

const DEFAULT_UNITS = ["pcs", "sets", "boxes", "packs", "kg", "rolls", "units"];

interface SettingsViewProps {
  profile: UserProfile;
  dbMode: DbMode;
  sessions: TransferSession[];
  onUpdateProfile: (patch: Partial<UserProfile>) => void;
  onExportAllExcel: () => void;
  onImportBackup: (sessions: TransferSession[]) => void;
}

export function SettingsView({
  profile,
  dbMode,
  sessions,
  onUpdateProfile,
  onExportAllExcel,
  onImportBackup,
}: SettingsViewProps) {
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const handleDownloadJsonBackup = () => {
    const payload = {
      exportedAt: new Date().toISOString(),
      version: 1,
      profile,
      sessions,
    };
    const blob = new Blob([JSON.stringify(payload, null, 2)], {
      type: "application/json",
    });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `stockflow-backup-${new Date().toISOString().slice(0, 10)}.json`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
    toast.success("Downloaded JSON backup");
  };

  const handleFileImport = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const parsed = JSON.parse(String(reader.result));
        if (Array.isArray(parsed)) {
          onImportBackup(parsed as TransferSession[]);
        } else if (parsed && Array.isArray(parsed.sessions)) {
          onImportBackup(parsed.sessions as TransferSession[]);
          if (parsed.profile) {
            onUpdateProfile(parsed.profile);
          }
        } else {
          toast.error("Invalid backup format");
        }
      } catch {
        toast.error("Could not parse backup file");
      }
    };
    reader.readAsText(file);
    e.target.value = "";
  };

  return (
    <div className="space-y-4 sm:space-y-5 max-w-3xl">
      <div>
        <h1 className="text-xl sm:text-2xl font-bold tracking-[-0.025em] text-[var(--ink)]">
          Settings & Profile
        </h1>
        <p className="text-xs sm:text-sm text-[var(--ink-muted)] mt-0.5">
          All changes save automatically. Profile details also appear on printed and Excel reports.
        </p>
      </div>

      {/* Profile Settings Card */}
      <section className="glass-panel rounded-3xl p-5 sm:p-6 space-y-5">
        <div className="flex items-center gap-4">
          <div
            className="h-14 w-14 rounded-2xl flex items-center justify-center text-white font-bold text-lg shadow-sm shrink-0 transition-colors"
            style={{ backgroundColor: profile.avatarColor }}
          >
            {getInitials(profile.fullName)}
          </div>
          <div className="min-w-0">
            <div className="flex items-center gap-1.5 text-sm font-semibold text-[var(--ink)]">
              <User className="h-4 w-4 text-[var(--accent)]" />
              Profile Identity
            </div>
            <p className="text-xs text-[var(--ink-muted)] mt-0.5">
              Customize your name, warehouse, and report attribution.
            </p>
          </div>
        </div>

        {/* Avatar Accent Swatches */}
        <div>
          <label className="block text-xs font-medium text-[var(--ink-secondary)] mb-2">
            Avatar Accent
          </label>
          <div className="flex flex-wrap items-center gap-2">
            {AVATAR_COLORS.map((color) => {
              const selected = profile.avatarColor === color;
              return (
                <button
                  key={color}
                  type="button"
                  onClick={() => onUpdateProfile({ avatarColor: color })}
                  aria-label={`Select avatar color ${color}`}
                  className={`h-7 w-7 rounded-full transition-transform cursor-pointer active:scale-90 ${
                    selected ? "ring-2 ring-offset-2 ring-[var(--accent)] scale-110" : "opacity-80 hover:opacity-100"
                  }`}
                  style={{ backgroundColor: color }}
                />
              );
            })}
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
          <div>
            <label
              htmlFor="profile-name"
              className="block text-xs font-medium text-[var(--ink-secondary)] mb-1.5"
            >
              Full Name
            </label>
            <input
              id="profile-name"
              type="text"
              value={profile.fullName}
              onChange={(e) => onUpdateProfile({ fullName: e.target.value })}
              className="w-full h-10 px-3.5 rounded-xl bg-white/80 dark:bg-slate-900/70 border border-[var(--hairline)] focus:border-[var(--accent)] text-base sm:text-sm text-[var(--ink)] outline-none"
            />
          </div>

          <div>
            <label
              htmlFor="profile-role"
              className="block text-xs font-medium text-[var(--ink-secondary)] mb-1.5"
            >
              Role / Title
            </label>
            <input
              id="profile-role"
              type="text"
              value={profile.role}
              onChange={(e) => onUpdateProfile({ role: e.target.value })}
              className="w-full h-10 px-3.5 rounded-xl bg-white/80 dark:bg-slate-900/70 border border-[var(--hairline)] focus:border-[var(--accent)] text-base sm:text-sm text-[var(--ink)] outline-none"
            />
          </div>

          <div>
            <label
              htmlFor="profile-company"
              className="block text-xs font-medium text-[var(--ink-secondary)] mb-1.5"
            >
              Company / Store Name
            </label>
            <input
              id="profile-company"
              type="text"
              value={profile.companyName}
              onChange={(e) => onUpdateProfile({ companyName: e.target.value })}
              className="w-full h-10 px-3.5 rounded-xl bg-white/80 dark:bg-slate-900/70 border border-[var(--hairline)] focus:border-[var(--accent)] text-base sm:text-sm text-[var(--ink)] outline-none"
            />
          </div>

          <div>
            <label
              htmlFor="profile-warehouse"
              className="block text-xs font-medium text-[var(--ink-secondary)] mb-1.5"
            >
              Warehouse / Location
            </label>
            <input
              id="profile-warehouse"
              type="text"
              value={profile.warehouseLocation}
              onChange={(e) => onUpdateProfile({ warehouseLocation: e.target.value })}
              className="w-full h-10 px-3.5 rounded-xl bg-white/80 dark:bg-slate-900/70 border border-[var(--hairline)] focus:border-[var(--accent)] text-base sm:text-sm text-[var(--ink)] outline-none"
            />
          </div>

          <div className="sm:col-span-2">
            <label
              htmlFor="profile-email"
              className="block text-xs font-medium text-[var(--ink-secondary)] mb-1.5"
            >
              Email Address
            </label>
            <input
              id="profile-email"
              type="email"
              value={profile.email}
              onChange={(e) => onUpdateProfile({ email: e.target.value })}
              className="w-full h-10 px-3.5 rounded-xl bg-white/80 dark:bg-slate-900/70 border border-[var(--hairline)] focus:border-[var(--accent)] text-base sm:text-sm text-[var(--ink)] outline-none"
            />
          </div>
        </div>
      </section>

      {/* Appearance & Defaults */}
      <section className="glass-panel rounded-3xl p-5 sm:p-6 space-y-5">
        <div>
          <h2 className="text-sm font-semibold text-[var(--ink)]">
            Appearance & Counting Defaults
          </h2>
          <p className="text-xs text-[var(--ink-muted)] mt-0.5">
            Personalize lighting and defaults for new transfers.
          </p>
        </div>

        <div className="space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
            <div>
              <div className="text-xs font-medium text-[var(--ink)]">Theme</div>
              <div className="text-[11px] text-[var(--ink-muted)]">
                Adaptive Liquid Glass for bright warehouses or dim docks
              </div>
            </div>
            <LiquidSegmentedControl<UserProfile["theme"]>
              layoutId="settings-theme-pill"
              size="sm"
              value={profile.theme}
              onChange={(theme) => onUpdateProfile({ theme })}
              options={[
                { value: "light", label: "Light", icon: <Sun className="h-3.5 w-3.5" /> },
                { value: "dark", label: "Dark", icon: <Moon className="h-3.5 w-3.5" /> },
                { value: "system", label: "Auto", icon: <Monitor className="h-3.5 w-3.5" /> },
              ]}
            />
          </div>

          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 pt-3 border-t border-[var(--hairline)]">
            <div>
              <div className="text-xs font-medium text-[var(--ink)]">Default Transfer Type</div>
              <div className="text-[11px] text-[var(--ink-muted)]">
                Pre-selected when starting a new transfer database
              </div>
            </div>
            <LiquidSegmentedControl<TransferType>
              layoutId="settings-transfer-pill"
              size="sm"
              value={profile.defaultTransferType}
              onChange={(defaultTransferType) =>
                onUpdateProfile({ defaultTransferType })
              }
              options={[
                { value: "stock_in", label: "Stock In" },
                { value: "stock_out", label: "Stock Out" },
                { value: "transfer", label: "Transfer" },
              ]}
            />
          </div>

          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 pt-3 border-t border-[var(--hairline)]">
            <div>
              <div className="text-xs font-medium text-[var(--ink)]">Default Product Unit</div>
              <div className="text-[11px] text-[var(--ink-muted)]">
                Applied automatically when adding a new product
              </div>
            </div>
            <select
              aria-label="Default unit"
              value={profile.defaultUnit}
              onChange={(e) => onUpdateProfile({ defaultUnit: e.target.value })}
              className="h-9 px-3 rounded-xl bg-white/80 dark:bg-slate-900/70 border border-[var(--hairline)] text-base sm:text-xs font-medium text-[var(--ink)] outline-none cursor-pointer"
            >
              {DEFAULT_UNITS.map((u) => (
                <option key={u} value={u}>
                  {u}
                </option>
              ))}
            </select>
          </div>
        </div>
      </section>

      {/* Database & Export Center */}
      <section className="glass-panel rounded-3xl p-5 sm:p-6 space-y-4">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="flex items-start gap-3">
            <div className="h-10 w-10 rounded-2xl bg-[var(--accent)]/12 text-[var(--accent)] flex items-center justify-center shrink-0">
              <Database className="h-5 w-5" />
            </div>
            <div>
              <h2 className="text-sm font-semibold text-[var(--ink)]">
                Database & Backup
              </h2>
              <p className="text-xs text-[var(--ink-muted)] mt-0.5">
                {dbMode === "neon"
                  ? "Connected to Neon Serverless PostgreSQL. All edits sync to the cloud automatically."
                  : "Running in zero-config Local Storage mode. Add DATABASE_URL from Neon (free) on Vercel to enable cloud sync across devices."}
              </p>
            </div>
          </div>

          <span
            className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold border ${
              dbMode === "neon"
                ? "bg-emerald-500/12 border-emerald-500/25 text-emerald-700 dark:text-emerald-300"
                : "bg-sky-500/12 border-sky-500/25 text-sky-700 dark:text-sky-300"
            }`}
          >
            {dbMode === "neon" ? (
              <>
                <Cloud className="h-3.5 w-3.5" />
                Neon Cloud DB
              </>
            ) : (
              <>
                <HardDrive className="h-3.5 w-3.5" />
                Local Storage
              </>
            )}
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 pt-2">
          <LiquidButton variant="primary" size="sm" onClick={onExportAllExcel}>
            <FileSpreadsheet className="h-3.5 w-3.5" />
            Export All Databases (.xlsx)
          </LiquidButton>
          <LiquidButton variant="glass" size="sm" onClick={handleDownloadJsonBackup}>
            <Download className="h-3.5 w-3.5" />
            Download JSON Backup
          </LiquidButton>
          <LiquidButton
            variant="glass"
            size="sm"
            onClick={() => fileInputRef.current?.click()}
          >
            <Upload className="h-3.5 w-3.5" />
            Restore JSON
          </LiquidButton>
          <input
            ref={fileInputRef}
            type="file"
            accept="application/json"
            onChange={handleFileImport}
            className="hidden"
          />
        </div>
      </section>
    </div>
  );
}

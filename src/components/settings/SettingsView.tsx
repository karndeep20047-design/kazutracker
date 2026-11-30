"use client";

import React, { useRef } from "react";
import { toast } from "sonner";
import {
  Cloud,
  Download,
  FileSpreadsheet,
  HardDrive,
  Monitor,
  Moon,
  Sun,
  Upload,
} from "lucide-react";
import type { TransferSession, TransferType, UserProfile } from "@/lib/types";
import type { DbMode } from "@/hooks/useInventoryStore";
import { getInitials } from "@/lib/utils";
import { LiquidButton } from "@/components/ui/LiquidButton";
import { LiquidSegmentedControl } from "@/components/ui/LiquidSegmentedControl";

const AVATAR_COLORS = [
  "#007AFF",
  "#34C759",
  "#0F766E",
  "#FF9500",
  "#FF2D55",
  "#32ADE6",
  "#30B0C7",
  "#48484A",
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
          toast.error("Invalid backup file format");
        }
      } catch {
        toast.error("Could not parse backup file");
      }
    };
    reader.readAsText(file);
    e.target.value = "";
  };

  return (
    <div className="space-y-7 max-w-2xl">
      <div className="pb-4 border-b border-[var(--hairline)]">
        <h1 className="text-[22px] sm:text-[26px] font-semibold tracking-[-0.03em] text-[var(--ink)]">
          Settings
        </h1>
        <p className="text-[13px] text-[var(--ink-muted)] mt-0.5">
          Changes save automatically and appear on exported Excel and print reports.
        </p>
      </div>

      {/* Profile Group (macOS System Settings inset rows) */}
      <section className="space-y-2">
        <h2 className="text-xs font-semibold text-[var(--ink-muted)] px-1">
          Profile
        </h2>
        <div className="mac-group rounded-xl divide-y divide-[var(--hairline)]">
          <div className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <div
                aria-hidden="true"
                className="h-11 w-11 rounded-full flex items-center justify-center text-white font-semibold text-sm shrink-0 transition-colors"
                style={{ backgroundColor: profile.avatarColor }}
              >
                {getInitials(profile.fullName)}
              </div>
              <div>
                <div className="text-[14px] font-semibold text-[var(--ink)]">
                  {profile.fullName || "Unnamed User"}
                </div>
                <div className="text-xs text-[var(--ink-muted)]">
                  {profile.companyName} · {profile.role}
                </div>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-1.5" role="group" aria-label="Avatar color">
              {AVATAR_COLORS.map((color) => {
                const selected = profile.avatarColor === color;
                return (
                  <button
                    key={color}
                    type="button"
                    onClick={() => onUpdateProfile({ avatarColor: color })}
                    aria-label={`Set avatar color ${color}`}
                    aria-pressed={selected}
                    className={`h-6 w-6 rounded-full transition-transform cursor-pointer active:scale-90 ${
                      selected
                        ? "ring-2 ring-offset-2 ring-[var(--accent)] ring-offset-[var(--surface-elevated)] scale-110"
                        : "opacity-80 hover:opacity-100"
                    }`}
                    style={{ backgroundColor: color }}
                  />
                );
              })}
            </div>
          </div>

          <div className="p-4 grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            <div>
              <label
                htmlFor="profile-name"
                className="block text-xs font-medium text-[var(--ink-secondary)] mb-1"
              >
                Full Name
              </label>
              <input
                id="profile-name"
                name="fullName"
                autoComplete="name"
                type="text"
                value={profile.fullName}
                onChange={(e) => onUpdateProfile({ fullName: e.target.value })}
                className="mac-input w-full h-9 px-3 rounded-lg text-base sm:text-[13px]"
              />
            </div>

            <div>
              <label
                htmlFor="profile-role"
                className="block text-xs font-medium text-[var(--ink-secondary)] mb-1"
              >
                Role
              </label>
              <input
                id="profile-role"
                name="organizationTitle"
                autoComplete="organization-title"
                type="text"
                value={profile.role}
                onChange={(e) => onUpdateProfile({ role: e.target.value })}
                className="mac-input w-full h-9 px-3 rounded-lg text-base sm:text-[13px]"
              />
            </div>

            <div>
              <label
                htmlFor="profile-company"
                className="block text-xs font-medium text-[var(--ink-secondary)] mb-1"
              >
                Company / Store
              </label>
              <input
                id="profile-company"
                name="organization"
                autoComplete="organization"
                type="text"
                value={profile.companyName}
                onChange={(e) => onUpdateProfile({ companyName: e.target.value })}
                className="mac-input w-full h-9 px-3 rounded-lg text-base sm:text-[13px]"
              />
            </div>

            <div>
              <label
                htmlFor="profile-warehouse"
                className="block text-xs font-medium text-[var(--ink-secondary)] mb-1"
              >
                Warehouse / Location
              </label>
              <input
                id="profile-warehouse"
                name="warehouseLocation"
                type="text"
                value={profile.warehouseLocation}
                onChange={(e) => onUpdateProfile({ warehouseLocation: e.target.value })}
                className="mac-input w-full h-9 px-3 rounded-lg text-base sm:text-[13px]"
              />
            </div>

            <div className="sm:col-span-2">
              <label
                htmlFor="profile-email"
                className="block text-xs font-medium text-[var(--ink-secondary)] mb-1"
              >
                Email
              </label>
              <input
                id="profile-email"
                name="email"
                autoComplete="email"
                spellCheck={false}
                type="email"
                value={profile.email}
                onChange={(e) => onUpdateProfile({ email: e.target.value })}
                className="mac-input w-full h-9 px-3 rounded-lg text-base sm:text-[13px]"
              />
            </div>
          </div>
        </div>
      </section>

      {/* Appearance & Defaults */}
      <section className="space-y-2">
        <h2 className="text-xs font-semibold text-[var(--ink-muted)] px-1">
          Appearance & Defaults
        </h2>
        <div className="mac-group rounded-xl divide-y divide-[var(--hairline)]">
          <div className="px-4 py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
            <div>
              <div className="text-[13px] font-medium text-[var(--ink)]">Appearance</div>
              <div className="text-xs text-[var(--ink-muted)]">
                Match your system or pick Light / Dark mode
              </div>
            </div>
            <LiquidSegmentedControl<UserProfile["theme"]>
              layoutId="settings-theme-pill"
              ariaLabel="Appearance theme"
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

          <div className="px-4 py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
            <div>
              <div className="text-[13px] font-medium text-[var(--ink)]">
                Default Transfer Type
              </div>
              <div className="text-xs text-[var(--ink-muted)]">
                Pre-selected when creating a new transfer
              </div>
            </div>
            <LiquidSegmentedControl<TransferType>
              layoutId="settings-transfer-pill"
              ariaLabel="Default transfer type"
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

          <div className="px-4 py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
            <div>
              <label htmlFor="default-unit" className="text-[13px] font-medium text-[var(--ink)]">
                Default Unit
              </label>
              <div className="text-xs text-[var(--ink-muted)]">
                Applied automatically to new product entries
              </div>
            </div>
            <select
              id="default-unit"
              value={profile.defaultUnit}
              onChange={(e) => onUpdateProfile({ defaultUnit: e.target.value })}
              className="mac-input h-8 px-2.5 rounded-lg text-base sm:text-xs font-medium cursor-pointer"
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

      {/* Database & Backup */}
      <section className="space-y-2">
        <h2 className="text-xs font-semibold text-[var(--ink-muted)] px-1">
          Database & Export
        </h2>
        <div className="mac-group rounded-xl divide-y divide-[var(--hairline)]">
          <div className="px-4 py-3.5 flex flex-wrap items-center justify-between gap-3">
            <div>
              <div className="text-[13px] font-medium text-[var(--ink)]">Storage Engine</div>
              <div className="text-xs text-[var(--ink-muted)] mt-0.5">
                {dbMode === "neon"
                  ? "Synced automatically with Neon Serverless PostgreSQL."
                  : "Using Local Storage. Set DATABASE_URL to enable Neon Cloud DB sync."}
              </div>
            </div>

            <span
              className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-medium border ${
                dbMode === "neon"
                  ? "bg-emerald-500/10 border-emerald-500/20 text-emerald-700 dark:text-emerald-300"
                  : "bg-[var(--surface-subtle)] border-[var(--hairline)] text-[var(--ink-secondary)]"
              }`}
            >
              {dbMode === "neon" ? (
                <>
                  <Cloud aria-hidden="true" className="h-3.5 w-3.5" />
                  Neon Cloud DB
                </>
              ) : (
                <>
                  <HardDrive aria-hidden="true" className="h-3.5 w-3.5" />
                  Local Storage
                </>
              )}
            </span>
          </div>

          <div className="px-4 py-3.5 flex flex-wrap items-center gap-2">
            <LiquidButton variant="primary" size="sm" onClick={onExportAllExcel}>
              <FileSpreadsheet aria-hidden="true" className="h-3.5 w-3.5" />
              Export All (.xlsx)
            </LiquidButton>
            <LiquidButton variant="glass" size="sm" onClick={handleDownloadJsonBackup}>
              <Download aria-hidden="true" className="h-3.5 w-3.5" />
              JSON Backup
            </LiquidButton>
            <LiquidButton
              variant="glass"
              size="sm"
              onClick={() => fileInputRef.current?.click()}
            >
              <Upload aria-hidden="true" className="h-3.5 w-3.5" />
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
        </div>
      </section>
    </div>
  );
}

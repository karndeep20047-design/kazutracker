import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";
import type { TransferType } from "./types";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export function createId(prefix = "id"): string {
  if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") {
    return `${prefix}_${crypto.randomUUID()}`;
  }
  return `${prefix}_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 10)}`;
}

export function formatDateTime(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return iso;
  return new Intl.DateTimeFormat(undefined, {
    month: "short",
    day: "numeric",
    year: "numeric",
    hour: "numeric",
    minute: "2-digit",
  }).format(date);
}

export function formatShortDate(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return iso;
  return new Intl.DateTimeFormat(undefined, {
    month: "short",
    day: "numeric",
    hour: "numeric",
    minute: "2-digit",
  }).format(date);
}

export function formatTimeOnly(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return "";
  return new Intl.DateTimeFormat(undefined, {
    hour: "numeric",
    minute: "2-digit",
    second: "2-digit",
  }).format(date);
}

export function getTransferTypeLabel(type: TransferType): string {
  switch (type) {
    case "stock_in":
      return "Stock In";
    case "stock_out":
      return "Stock Out";
    case "transfer":
      return "Transfer";
  }
}

export function getTransferTypeBadgeStyle(type: TransferType): {
  bg: string;
  text: string;
  dot: string;
} {
  switch (type) {
    case "stock_in":
      return {
        bg: "bg-emerald-500/12 dark:bg-emerald-400/15 border-emerald-500/20",
        text: "text-emerald-700 dark:text-emerald-300",
        dot: "bg-emerald-500",
      };
    case "stock_out":
      return {
        bg: "bg-amber-500/12 dark:bg-amber-400/15 border-amber-500/20",
        text: "text-amber-700 dark:text-amber-300",
        dot: "bg-amber-500",
      };
    case "transfer":
      return {
        bg: "bg-sky-500/12 dark:bg-sky-400/15 border-sky-500/20",
        text: "text-sky-700 dark:text-sky-300",
        dot: "bg-sky-500",
      };
  }
}

export function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return "SF";
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

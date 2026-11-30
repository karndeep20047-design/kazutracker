"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { toast } from "sonner";
import {
  DEFAULT_PROFILE,
  type ProductItem,
  type SubItem,
  type TransferSession,
  type TransferType,
  type UserProfile,
  getSubTotal,
} from "@/lib/types";
import type { BootstrapData } from "@/db/queries";
import type { SessionPatchOp } from "@/app/api/sessions/[id]/route";
import { createId, formatShortDate, getTransferTypeLabel } from "@/lib/utils";

const SESSIONS_STORAGE_KEY = "stockflow_sessions_v1";
const PROFILE_STORAGE_KEY = "stockflow_profile_v1";
const ACTIVE_SESSION_KEY = "stockflow_active_session_v1";

export type DbMode = "neon" | "local";
export type SaveState = "idle" | "saving" | "saved" | "error";

function createStarterSessions(): TransferSession[] {
  const now = new Date();
  const oneHourAgo = new Date(now.getTime() - 55 * 60 * 1000).toISOString();
  const yesterday = new Date(now.getTime() - 26 * 60 * 60 * 1000).toISOString();
  const sessionId = "ses_starter_receiving";
  const item1Id = "prd_starter_spring_assemblies";
  const item2Id = "prd_starter_brake_pads";
  const item3Id = "prd_starter_bearing_kits";

  const prevSessionId = "ses_starter_batch_19";
  const prevItem1 = "prd_starter_prev_spring";
  const prevItem2 = "prd_starter_prev_clutch";

  return [
    {
      id: sessionId,
      type: "stock_in",
      title: `Stock In — ${formatShortDate(oneHourAgo)}`,
      reference: "Dock A Receiving",
      createdAt: oneHourAgo,
      updatedAt: now.toISOString(),
      items: [
        {
          id: item1Id,
          sessionId,
          name: "Spring Assemblies",
          sku: "SA-402",
          unit: "pcs",
          baseQuantity: 18,
          subItems: [
            {
              id: "sub_starter_1",
              itemId: item1Id,
              note: "Upcountry",
              quantity: 6,
              createdAt: oneHourAgo,
            },
            {
              id: "sub_starter_2",
              itemId: item1Id,
              note: "Inspect seal",
              quantity: 2,
              createdAt: oneHourAgo,
            },
          ],
          createdAt: oneHourAgo,
          updatedAt: now.toISOString(),
        },
        {
          id: item2Id,
          sessionId,
          name: "Hydraulic Brake Pads",
          sku: "HBP-118",
          unit: "sets",
          baseQuantity: 14,
          subItems: [
            {
              id: "sub_starter_3",
              itemId: item2Id,
              note: "Upcountry",
              quantity: 4,
              createdAt: oneHourAgo,
            },
          ],
          createdAt: oneHourAgo,
          updatedAt: now.toISOString(),
        },
        {
          id: item3Id,
          sessionId,
          name: "Bearing Housing Kits",
          sku: "BHK-905",
          unit: "boxes",
          baseQuantity: 9,
          subItems: [],
          createdAt: oneHourAgo,
          updatedAt: now.toISOString(),
        },
      ],
    },
    {
      id: prevSessionId,
      type: "stock_in",
      title: `Stock In — ${formatShortDate(yesterday)}`,
      reference: "Supplier Batch #19",
      createdAt: yesterday,
      updatedAt: yesterday,
      items: [
        {
          id: prevItem1,
          sessionId: prevSessionId,
          name: "Spring Assemblies",
          sku: "SA-402",
          unit: "pcs",
          baseQuantity: 22,
          subItems: [
            {
              id: "sub_starter_4",
              itemId: prevItem1,
              note: "Reserve shelf",
              quantity: 5,
              createdAt: yesterday,
            },
          ],
          createdAt: yesterday,
          updatedAt: yesterday,
        },
        {
          id: prevItem2,
          sessionId: prevSessionId,
          name: "Clutch Cable Lines",
          sku: "CCL-210",
          unit: "pcs",
          baseQuantity: 30,
          subItems: [],
          createdAt: yesterday,
          updatedAt: yesterday,
        },
      ],
    },
  ];
}

let cloudSeedInFlight = false;

function writeLocalSessions(sessions: TransferSession[]) {
  try {
    localStorage.setItem(SESSIONS_STORAGE_KEY, JSON.stringify(sessions));
  } catch {
    // Ignore storage quota errors
  }
}

export function useInventoryStore(initialData?: BootstrapData) {
  const hasServerNeonData =
    initialData?.mode === "neon" && Array.isArray(initialData.sessions);

  const [sessions, setSessions] = useState<TransferSession[]>(() =>
    hasServerNeonData ? initialData.sessions! : []
  );
  const [activeSessionId, setActiveSessionId] = useState<string | null>(() =>
    hasServerNeonData ? initialData.sessions![0]?.id ?? null : null
  );
  const [profile, setProfile] = useState<UserProfile>(() =>
    initialData?.profile ? { ...DEFAULT_PROFILE, ...initialData.profile } : DEFAULT_PROFILE
  );
  const [dbMode, setDbMode] = useState<DbMode>(() => initialData?.mode ?? "local");
  const [saveState, setSaveState] = useState<SaveState>("saved");
  const [lastSavedAt, setLastSavedAt] = useState<string>(() => new Date().toISOString());
  const [hydrated, setHydrated] = useState<boolean>(() =>
    Boolean(hasServerNeonData && initialData.sessions!.length > 0)
  );

  // Refs for instant zero-lag mutations without side effects inside React state updaters
  const sessionsRef = useRef<TransferSession[]>(sessions);
  const profileRef = useRef<UserProfile>(profile);
  const dbModeRef = useRef<DbMode>(dbMode);
  const activeWritesRef = useRef(0);
  const slowIndicatorTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const lastDbActivityRef = useRef<number>(Date.now());

  // Per-key micro-coalescing queues (e.g. qty:<itemId>, sub:<subId>, meta:<sessionId>)
  const debounceTimersRef = useRef<Map<string, ReturnType<typeof setTimeout>>>(new Map());
  const inFlightKeysRef = useRef<Set<string>>(new Set());
  const pendingPayloadRef = useRef<Map<string, () => Promise<void>>>(new Map());
  const profileTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  sessionsRef.current = sessions;
  profileRef.current = profile;
  dbModeRef.current = dbMode;

  // Apply theme to document element
  useEffect(() => {
    if (typeof window === "undefined") return;
    const root = document.documentElement;
    const applyTheme = (theme: UserProfile["theme"]) => {
      if (theme === "dark") {
        root.classList.add("dark");
      } else if (theme === "light") {
        root.classList.remove("dark");
      } else {
        const prefersDark = window.matchMedia("(prefers-color-scheme: dark)").matches;
        root.classList.toggle("dark", prefersDark);
      }
    };

    applyTheme(profile.theme);

    if (profile.theme === "system") {
      const media = window.matchMedia("(prefers-color-scheme: dark)");
      const listener = () => applyTheme("system");
      media.addEventListener("change", listener);
      return () => media.removeEventListener("change", listener);
    }
  }, [profile.theme]);

  // Proactive Neon warmup when user returns after tab idle (> 4 min, before Neon 5-min sleep)
  useEffect(() => {
    if (typeof window === "undefined") return;

    const warmIfIdle = () => {
      if (dbModeRef.current !== "neon") return;
      if (document.visibilityState === "hidden") return;
      if (Date.now() - lastDbActivityRef.current > 4 * 60 * 1000) {
        lastDbActivityRef.current = Date.now();
        void fetch("/api/health?warm=1", { cache: "no-store" }).catch(() => {});
      }
    };

    document.addEventListener("visibilitychange", warmIfIdle);
    window.addEventListener("focus", warmIfIdle);
    return () => {
      document.removeEventListener("visibilitychange", warmIfIdle);
      window.removeEventListener("focus", warmIfIdle);
    };
  }, []);

  // Track in-flight cloud writes with calm non-flickery status
  const trackWrite = useCallback(async (work: () => Promise<void>) => {
    activeWritesRef.current += 1;
    lastDbActivityRef.current = Date.now();

    // Only surface "Saving…" if cloud sync takes > 350ms so normal taps feel completely instant
    if (!slowIndicatorTimerRef.current) {
      slowIndicatorTimerRef.current = setTimeout(() => {
        slowIndicatorTimerRef.current = null;
        if (activeWritesRef.current > 0) {
          setSaveState("saving");
        }
      }, 350);
    }

    try {
      await work();
      lastDbActivityRef.current = Date.now();
      setLastSavedAt(new Date().toISOString());
    } catch {
      setSaveState("error");
      return;
    } finally {
      activeWritesRef.current = Math.max(0, activeWritesRef.current - 1);
      if (activeWritesRef.current === 0) {
        if (slowIndicatorTimerRef.current) {
          clearTimeout(slowIndicatorTimerRef.current);
          slowIndicatorTimerRef.current = null;
        }
        setSaveState("saved");
      }
    }
  }, []);

  const executeKeyedWrite = useCallback(
    async (key: string, runner: () => Promise<void>) => {
      if (inFlightKeysRef.current.has(key)) {
        pendingPayloadRef.current.set(key, runner);
        return;
      }

      inFlightKeysRef.current.add(key);
      try {
        await trackWrite(runner);
      } finally {
        inFlightKeysRef.current.delete(key);
      }

      const nextRunner = pendingPayloadRef.current.get(key);
      if (nextRunner) {
        pendingPayloadRef.current.delete(key);
        void executeKeyedWrite(key, nextRunner);
      }
    },
    [trackWrite]
  );

  const dispatchPatch = useCallback(
    (sessionId: string, body: SessionPatchOp, coalesceKey?: string, delayMs = 0) => {
      if (dbModeRef.current !== "neon") return;

      const runner = async () => {
        const res = await fetch(`/api/sessions/${encodeURIComponent(sessionId)}`, {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(body),
          keepalive: true,
        });
        if (!res.ok) throw new Error("Patch failed");
      };

      const key = coalesceKey ?? `op:${sessionId}:${Date.now()}:${Math.random()}`;
      const existingTimer = debounceTimersRef.current.get(key);
      if (existingTimer) clearTimeout(existingTimer);

      if (delayMs <= 0) {
        debounceTimersRef.current.delete(key);
        void executeKeyedWrite(key, runner);
      } else {
        const timer = setTimeout(() => {
          debounceTimersRef.current.delete(key);
          void executeKeyedWrite(key, runner);
        }, delayMs);
        debounceTimersRef.current.set(key, timer);
      }
    },
    [executeKeyedWrite]
  );

  const dispatchFullUpsert = useCallback(
    (session: TransferSession) => {
      if (dbModeRef.current !== "neon") return;
      const key = `full:${session.id}`;
      void executeKeyedWrite(key, async () => {
        const res = await fetch(`/api/sessions/${encodeURIComponent(session.id)}`, {
          method: "PUT",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(session),
          keepalive: true,
        });
        if (!res.ok) throw new Error("Upsert failed");
      });
    },
    [executeKeyedWrite]
  );

  // Initial client reconciliation (zero fetch if SSR already delivered Neon data!)
  useEffect(() => {
    let cancelled = false;

    const syncLocalAndInitial = async () => {
      let savedActiveId: string | null = null;
      try {
        savedActiveId = localStorage.getItem(ACTIVE_SESSION_KEY);
      } catch {
        // Ignore
      }

      // Case A: Server Component already hydrated live Neon data -> 0ms load, zero extra fetch!
      if (hasServerNeonData && initialData?.sessions) {
        if (initialData.sessions.length > 0) {
          if (savedActiveId && initialData.sessions.some((s) => s.id === savedActiveId)) {
            setActiveSessionId(savedActiveId);
          }
          writeLocalSessions(initialData.sessions);
          if (initialData.profile) {
            try {
              localStorage.setItem(PROFILE_STORAGE_KEY, JSON.stringify(initialData.profile));
            } catch {
              // Ignore
            }
          }
          setHydrated(true);
          return;
        }

        // Neon is connected but empty -> check if first-ever load to seed starter sessions once
        let localSessions: TransferSession[] | null = null;
        try {
          const raw = localStorage.getItem(SESSIONS_STORAGE_KEY);
          if (raw) {
            const parsed = JSON.parse(raw) as TransferSession[];
            if (Array.isArray(parsed)) localSessions = parsed;
          }
        } catch {
          // Ignore
        }

        const starter = localSessions !== null ? localSessions : createStarterSessions();
        if (!cancelled) {
          sessionsRef.current = starter;
          setSessions(starter);
          setActiveSessionId(starter[0]?.id ?? null);
          setHydrated(true);
          writeLocalSessions(starter);
        }

        if (starter.length > 0 && !cloudSeedInFlight) {
          cloudSeedInFlight = true;
          try {
            await Promise.all(
              starter.map((ses) =>
                fetch(`/api/sessions/${encodeURIComponent(ses.id)}`, {
                  method: "PUT",
                  headers: { "Content-Type": "application/json" },
                  body: JSON.stringify(ses),
                })
              )
            );
          } finally {
            cloudSeedInFlight = false;
          }
        }
        return;
      }

      // Case B: Local mode (or SSR fallback) -> hydrate instantly from localStorage
      let localSessions: TransferSession[] | null = null;
      let localProfile: UserProfile | null = null;
      try {
        const rawSessions = localStorage.getItem(SESSIONS_STORAGE_KEY);
        if (rawSessions) {
          const parsed = JSON.parse(rawSessions) as TransferSession[];
          if (Array.isArray(parsed)) localSessions = parsed;
        }
        const rawProfile = localStorage.getItem(PROFILE_STORAGE_KEY);
        if (rawProfile) {
          localProfile = { ...DEFAULT_PROFILE, ...JSON.parse(rawProfile) };
        }
      } catch {
        // Ignore
      }

      const initialSessions = localSessions !== null ? localSessions : createStarterSessions();
      const initialProfile = localProfile ?? DEFAULT_PROFILE;

      if (!cancelled) {
        sessionsRef.current = initialSessions;
        setSessions(initialSessions);
        setProfile(initialProfile);
        setActiveSessionId(
          savedActiveId && initialSessions.some((s) => s.id === savedActiveId)
            ? savedActiveId
            : initialSessions[0]?.id ?? null
        );
        setHydrated(true);
      }
    };

    syncLocalAndInitial();
    return () => {
      cancelled = true;
    };
  }, [hasServerNeonData, initialData]);

  // Persist active session tab selection
  useEffect(() => {
    if (!hydrated || !activeSessionId) return;
    try {
      localStorage.setItem(ACTIVE_SESSION_KEY, activeSessionId);
    } catch {
      // Ignore
    }
  }, [activeSessionId, hydrated]);

  // Helper to commit a session state update synchronously + mirror to localStorage
  const commitSessions = useCallback((next: TransferSession[]) => {
    sessionsRef.current = next;
    setSessions(next);
    writeLocalSessions(next);
  }, []);

  const createSession = useCallback(
    (options?: { type?: TransferType; title?: string; reference?: string }) => {
      const nowIso = new Date().toISOString();
      const type = options?.type ?? profile.defaultTransferType ?? "stock_in";
      const label = getTransferTypeLabel(type);
      const title = options?.title?.trim() || `${label} — ${formatShortDate(nowIso)}`;

      const newSession: TransferSession = {
        id: createId("ses"),
        type,
        title,
        reference: options?.reference?.trim() || "",
        createdAt: nowIso,
        updatedAt: nowIso,
        items: [],
      };

      commitSessions([newSession, ...sessionsRef.current]);
      setActiveSessionId(newSession.id);

      // Fires immediately (0ms delay) — single INSERT statement!
      dispatchPatch(newSession.id, {
        op: "create_session",
        session: {
          id: newSession.id,
          type: newSession.type,
          title: newSession.title,
          reference: newSession.reference,
          createdAt: newSession.createdAt,
          updatedAt: newSession.updatedAt,
        },
      });

      toast.success(`Created ${title}`);
      return newSession;
    },
    [profile.defaultTransferType, commitSessions, dispatchPatch]
  );

  const updateSessionMeta = useCallback(
    (
      sessionId: string,
      patch: Partial<Pick<TransferSession, "title" | "reference" | "type">>
    ) => {
      const nowIso = new Date().toISOString();
      const next = sessionsRef.current.map((ses) =>
        ses.id === sessionId ? { ...ses, ...patch, updatedAt: nowIso } : ses
      );
      commitSessions(next);

      dispatchPatch(
        sessionId,
        { op: "update_session", patch, updatedAt: nowIso },
        `meta:${sessionId}`,
        60
      );
    },
    [commitSessions, dispatchPatch]
  );

  const deleteSession = useCallback(
    (sessionId: string) => {
      const target = sessionsRef.current.find((s) => s.id === sessionId);
      if (!target) return;

      const remaining = sessionsRef.current.filter((s) => s.id !== sessionId);
      commitSessions(remaining);
      if (activeSessionId === sessionId) {
        setActiveSessionId(remaining[0]?.id ?? null);
      }

      if (dbModeRef.current === "neon") {
        void trackWrite(async () => {
          const res = await fetch(`/api/sessions/${encodeURIComponent(sessionId)}`, {
            method: "DELETE",
            keepalive: true,
          });
          if (!res.ok) throw new Error("Delete failed");
        });
      }

      toast(`Deleted “${target.title}”`, {
        action: {
          label: "Undo",
          onClick: () => {
            commitSessions([target, ...sessionsRef.current]);
            setActiveSessionId(target.id);
            dispatchFullUpsert(target);
          },
        },
      });
    },
    [activeSessionId, commitSessions, dispatchFullUpsert, trackWrite]
  );

  const addProduct = useCallback(
    (
      sessionId: string,
      input: { name: string; initialQuantity?: number; unit?: string; sku?: string }
    ) => {
      const trimmedName = input.name.trim();
      if (!trimmedName) return null;

      const nowIso = new Date().toISOString();
      const newItem: ProductItem = {
        id: createId("prd"),
        sessionId,
        name: trimmedName,
        sku: input.sku?.trim() || "",
        unit: input.unit?.trim() || profile.defaultUnit || "pcs",
        baseQuantity: Math.max(0, Math.round(input.initialQuantity ?? 1)),
        subItems: [],
        createdAt: nowIso,
        updatedAt: nowIso,
      };

      const next = sessionsRef.current.map((ses) =>
        ses.id === sessionId
          ? { ...ses, items: [newItem, ...ses.items], updatedAt: nowIso }
          : ses
      );
      commitSessions(next);

      // Fires immediately (0ms) — 1 single SQL INSERT!
      dispatchPatch(sessionId, {
        op: "add_item",
        item: {
          id: newItem.id,
          sessionId: newItem.sessionId,
          name: newItem.name,
          sku: newItem.sku,
          unit: newItem.unit,
          baseQuantity: newItem.baseQuantity,
          createdAt: newItem.createdAt,
          updatedAt: newItem.updatedAt,
        },
      });

      return newItem;
    },
    [profile.defaultUnit, commitSessions, dispatchPatch]
  );

  const updateProductTotal = useCallback(
    (sessionId: string, itemId: string, nextTotal: number) => {
      const safeTotal = Math.max(0, Math.round(nextTotal));
      const nowIso = new Date().toISOString();
      let computedBase = 0;

      const next = sessionsRef.current.map((ses) => {
        if (ses.id !== sessionId) return ses;
        return {
          ...ses,
          updatedAt: nowIso,
          items: ses.items.map((item) => {
            if (item.id !== itemId) return item;
            const subSum = getSubTotal(item);
            computedBase = Math.max(0, safeTotal - subSum);
            return { ...item, baseQuantity: computedBase, updatedAt: nowIso };
          }),
        };
      });

      commitSessions(next);

      // Micro-coalesced 45ms per-item UPDATE (1 single indexed SQL statement!)
      dispatchPatch(
        sessionId,
        {
          op: "set_qty",
          itemId,
          baseQuantity: computedBase,
          updatedAt: nowIso,
        },
        `qty:${itemId}`,
        45
      );
    },
    [commitSessions, dispatchPatch]
  );

  const updateProductMeta = useCallback(
    (
      sessionId: string,
      itemId: string,
      patch: Partial<Pick<ProductItem, "name" | "unit" | "sku">>
    ) => {
      const nowIso = new Date().toISOString();
      const next = sessionsRef.current.map((ses) =>
        ses.id === sessionId
          ? {
              ...ses,
              updatedAt: nowIso,
              items: ses.items.map((item) =>
                item.id === itemId ? { ...item, ...patch, updatedAt: nowIso } : item
              ),
            }
          : ses
      );
      commitSessions(next);

      dispatchPatch(
        sessionId,
        { op: "update_item", itemId, patch, updatedAt: nowIso },
        `itemMeta:${itemId}`,
        0
      );
    },
    [commitSessions, dispatchPatch]
  );

  const deleteProduct = useCallback(
    (sessionId: string, itemId: string) => {
      const session = sessionsRef.current.find((s) => s.id === sessionId);
      const removed = session?.items.find((i) => i.id === itemId);
      if (!removed) return;

      const nowIso = new Date().toISOString();
      const next = sessionsRef.current.map((ses) =>
        ses.id === sessionId
          ? {
              ...ses,
              updatedAt: nowIso,
              items: ses.items.filter((item) => item.id !== itemId),
            }
          : ses
      );
      commitSessions(next);

      // Fires immediately (0ms) — single SQL DELETE!
      dispatchPatch(sessionId, { op: "delete_item", itemId, updatedAt: nowIso });

      toast(`Removed “${removed.name}”`, {
        action: {
          label: "Undo",
          onClick: () => {
            const restored = sessionsRef.current.map((ses) =>
              ses.id === sessionId
                ? {
                    ...ses,
                    updatedAt: new Date().toISOString(),
                    items: [removed, ...ses.items],
                  }
                : ses
            );
            commitSessions(restored);
            const restoredSession = restored.find((s) => s.id === sessionId);
            if (restoredSession) dispatchFullUpsert(restoredSession);
          },
        },
      });
    },
    [commitSessions, dispatchPatch, dispatchFullUpsert]
  );

  const addSubItem = useCallback(
    (sessionId: string, itemId: string, input: { note: string; quantity: number }) => {
      const trimmedNote = input.note.trim();
      const qty = Math.max(1, Math.round(input.quantity));
      if (!trimmedNote) return;

      const nowIso = new Date().toISOString();
      const newSub: SubItem = {
        id: createId("sub"),
        itemId,
        note: trimmedNote,
        quantity: qty,
        createdAt: nowIso,
      };

      const next = sessionsRef.current.map((ses) =>
        ses.id === sessionId
          ? {
              ...ses,
              updatedAt: nowIso,
              items: ses.items.map((item) =>
                item.id === itemId
                  ? { ...item, subItems: [...item.subItems, newSub], updatedAt: nowIso }
                  : item
              ),
            }
          : ses
      );
      commitSessions(next);

      // Fires immediately (0ms) — single SQL INSERT!
      dispatchPatch(sessionId, { op: "add_sub", sub: newSub, updatedAt: nowIso });
    },
    [commitSessions, dispatchPatch]
  );

  const updateSubItem = useCallback(
    (
      sessionId: string,
      itemId: string,
      subId: string,
      patch: Partial<Pick<SubItem, "note" | "quantity">>
    ) => {
      const nowIso = new Date().toISOString();
      const normalizedPatch = {
        ...patch,
        quantity:
          patch.quantity !== undefined ? Math.max(1, Math.round(patch.quantity)) : undefined,
      };

      const next = sessionsRef.current.map((ses) =>
        ses.id === sessionId
          ? {
              ...ses,
              updatedAt: nowIso,
              items: ses.items.map((item) =>
                item.id === itemId
                  ? {
                      ...item,
                      updatedAt: nowIso,
                      subItems: item.subItems.map((sub) =>
                        sub.id === subId
                          ? {
                              ...sub,
                              ...patch,
                              quantity: normalizedPatch.quantity ?? sub.quantity,
                            }
                          : sub
                      ),
                    }
                  : item
              ),
            }
          : ses
      );
      commitSessions(next);

      dispatchPatch(
        sessionId,
        {
          op: "update_sub",
          itemId,
          subId,
          patch: normalizedPatch,
          updatedAt: nowIso,
        },
        `sub:${subId}`,
        45
      );
    },
    [commitSessions, dispatchPatch]
  );

  const deleteSubItem = useCallback(
    (sessionId: string, itemId: string, subId: string) => {
      const nowIso = new Date().toISOString();
      const next = sessionsRef.current.map((ses) =>
        ses.id === sessionId
          ? {
              ...ses,
              updatedAt: nowIso,
              items: ses.items.map((item) =>
                item.id === itemId
                  ? {
                      ...item,
                      updatedAt: nowIso,
                      subItems: item.subItems.filter((sub) => sub.id !== subId),
                    }
                  : item
              ),
            }
          : ses
      );
      commitSessions(next);

      // Fires immediately (0ms) — single SQL DELETE!
      dispatchPatch(sessionId, { op: "delete_sub", itemId, subId, updatedAt: nowIso });
    },
    [commitSessions, dispatchPatch]
  );

  const updateProfile = useCallback(
    (patch: Partial<UserProfile>) => {
      const next: UserProfile = {
        ...profileRef.current,
        ...patch,
        updatedAt: new Date().toISOString(),
      };
      profileRef.current = next;
      setProfile(next);

      try {
        localStorage.setItem(PROFILE_STORAGE_KEY, JSON.stringify(next));
      } catch {
        // Ignore
      }

      if (dbModeRef.current !== "neon") return;

      if (profileTimerRef.current) clearTimeout(profileTimerRef.current);
      profileTimerRef.current = setTimeout(() => {
        profileTimerRef.current = null;
        void executeKeyedWrite("profile", async () => {
          const res = await fetch("/api/profile", {
            method: "PUT",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify(profileRef.current),
            keepalive: true,
          });
          if (!res.ok) throw new Error("Profile save failed");
        });
      }, 100);
    },
    [executeKeyedWrite]
  );

  const importBackup = useCallback(
    (importedSessions: TransferSession[]) => {
      if (!Array.isArray(importedSessions) || importedSessions.length === 0) {
        toast.error("Backup file contains no transfer sessions");
        return;
      }
      commitSessions(importedSessions);
      setActiveSessionId(importedSessions[0].id);
      for (const s of importedSessions) {
        dispatchFullUpsert(s);
      }
      toast.success(`Restored ${importedSessions.length} transfer databases`);
    },
    [commitSessions, dispatchFullUpsert]
  );

  const activeSession = useMemo(
    () => sessions.find((s) => s.id === activeSessionId) ?? sessions[0] ?? null,
    [sessions, activeSessionId]
  );

  const knownProductNames = useMemo(() => {
    const set = new Set<string>();
    for (const s of sessions) {
      for (const item of s.items) {
        if (item.name.trim()) set.add(item.name.trim());
      }
    }
    return Array.from(set).sort();
  }, [sessions]);

  const knownNotes = useMemo(() => {
    const defaults = ["Upcountry", "Damaged", "Priority", "Hold", "Return"];
    const set = new Set<string>(defaults);
    for (const s of sessions) {
      for (const item of s.items) {
        for (const sub of item.subItems) {
          if (sub.note.trim()) set.add(sub.note.trim());
        }
      }
    }
    return Array.from(set).slice(0, 8);
  }, [sessions]);

  return {
    hydrated,
    sessions,
    activeSession,
    activeSessionId: activeSession?.id ?? null,
    setActiveSessionId,
    profile,
    dbMode,
    saveState,
    lastSavedAt,
    knownProductNames,
    knownNotes,
    createSession,
    updateSessionMeta,
    deleteSession,
    addProduct,
    updateProductTotal,
    updateProductMeta,
    deleteProduct,
    addSubItem,
    updateSubItem,
    deleteSubItem,
    updateProfile,
    importBackup,
  };
}

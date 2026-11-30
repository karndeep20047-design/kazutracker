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

export function useInventoryStore() {
  const [sessions, setSessions] = useState<TransferSession[]>([]);
  const [activeSessionId, setActiveSessionId] = useState<string | null>(null);
  const [profile, setProfile] = useState<UserProfile>(DEFAULT_PROFILE);
  const [dbMode, setDbMode] = useState<DbMode>("local");
  const [saveState, setSaveState] = useState<SaveState>("saved");
  const [lastSavedAt, setLastSavedAt] = useState<string>(new Date().toISOString());
  const [hydrated, setHydrated] = useState(false);

  const syncTimersRef = useRef<Map<string, ReturnType<typeof setTimeout>>>(new Map());
  const inFlightSyncRef = useRef<Set<string>>(new Set());
  const queuedSyncRef = useRef<Map<string, TransferSession>>(new Map());
  const profileTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const dbModeRef = useRef<DbMode>("local");

  useEffect(() => {
    dbModeRef.current = dbMode;
  }, [dbMode]);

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

  // Initial hydration: instant local load + check Neon cloud DB
  useEffect(() => {
    let cancelled = false;

    const loadInitial = async () => {
      // 1. Load local cache immediately so UI renders with zero flash
      let localSessions: TransferSession[] | null = null;
      let localProfile: UserProfile | null = null;
      let savedActiveId: string | null = null;

      try {
        const rawSessions = localStorage.getItem(SESSIONS_STORAGE_KEY);
        if (rawSessions) {
          const parsed = JSON.parse(rawSessions) as TransferSession[];
          if (Array.isArray(parsed)) {
            localSessions = parsed;
          }
        }
        const rawProfile = localStorage.getItem(PROFILE_STORAGE_KEY);
        if (rawProfile) {
          localProfile = { ...DEFAULT_PROFILE, ...JSON.parse(rawProfile) };
        }
        savedActiveId = localStorage.getItem(ACTIVE_SESSION_KEY);
      } catch {
        // Ignore storage read errors
      }

      const initialSessions = localSessions !== null ? localSessions : createStarterSessions();
      const initialProfile = localProfile ?? DEFAULT_PROFILE;

      if (!cancelled) {
        setSessions(initialSessions);
        setProfile(initialProfile);
        setActiveSessionId(
          savedActiveId && initialSessions.some((s) => s.id === savedActiveId)
            ? savedActiveId
            : initialSessions[0]?.id ?? null
        );
        setHydrated(true);
      }

      // 2. Single fast round-trip to /api/bootstrap (returns sessions + profile in 1 SQL query)
      try {
        const res = await fetch("/api/bootstrap", { cache: "no-store" });
        if (cancelled || !res.ok) return;

        const data = (await res.json()) as {
          mode: DbMode;
          sessions: TransferSession[] | null;
          profile: UserProfile | null;
        };

        setDbMode(data.mode);

        if (data.mode === "neon" && Array.isArray(data.sessions)) {
          if (data.sessions.length > 0) {
            setSessions(data.sessions);
            setActiveSessionId((curr) =>
              curr && data.sessions!.some((s) => s.id === curr)
                ? curr
                : data.sessions![0].id
            );
            localStorage.setItem(SESSIONS_STORAGE_KEY, JSON.stringify(data.sessions));
          } else if (initialSessions.length > 0 && !cloudSeedInFlight) {
            // Seed newly connected empty Neon DB once with deterministic IDs
            cloudSeedInFlight = true;
            try {
              await Promise.all(
                initialSessions.map((ses) =>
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
        }

        if (data.mode === "neon" && data.profile) {
          setProfile(data.profile);
          localStorage.setItem(PROFILE_STORAGE_KEY, JSON.stringify(data.profile));
        }
      } catch {
        // Stay gracefully in local mode
      }
    };

    loadInitial();
    return () => {
      cancelled = true;
    };
  }, []);

  // Persist local cache whenever sessions change
  useEffect(() => {
    if (!hydrated) return;
    try {
      localStorage.setItem(SESSIONS_STORAGE_KEY, JSON.stringify(sessions));
    } catch {
      // Ignore quota errors
    }
  }, [sessions, hydrated]);

  useEffect(() => {
    if (!hydrated || !activeSessionId) return;
    try {
      localStorage.setItem(ACTIVE_SESSION_KEY, activeSessionId);
    } catch {
      // Ignore
    }
  }, [activeSessionId, hydrated]);

  const flushSessionToNeon = useCallback(async (session: TransferSession) => {
    const id = session.id;
    if (inFlightSyncRef.current.has(id)) {
      queuedSyncRef.current.set(id, session);
      return;
    }

    inFlightSyncRef.current.add(id);
    try {
      const res = await fetch(`/api/sessions/${encodeURIComponent(id)}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(session),
        keepalive: true,
      });
      if (!res.ok) throw new Error("Sync failed");
      setLastSavedAt(new Date().toISOString());
    } catch {
      setSaveState("error");
      return;
    } finally {
      inFlightSyncRef.current.delete(id);
    }

    const nextQueued = queuedSyncRef.current.get(id);
    if (nextQueued) {
      queuedSyncRef.current.delete(id);
      void flushSessionToNeon(nextQueued);
    } else if (inFlightSyncRef.current.size === 0 && syncTimersRef.current.size === 0) {
      setSaveState("saved");
    }
  }, []);

  const scheduleSessionSync = useCallback(
    (session: TransferSession) => {
      const nowIso = new Date().toISOString();
      setSaveState("saving");

      const existing = syncTimersRef.current.get(session.id);
      if (existing) clearTimeout(existing);

      const timer = setTimeout(() => {
        syncTimersRef.current.delete(session.id);

        if (dbModeRef.current === "neon") {
          void flushSessionToNeon(session);
        } else {
          setSaveState("saved");
          setLastSavedAt(nowIso);
        }
      }, dbModeRef.current === "neon" ? 120 : 90);

      syncTimersRef.current.set(session.id, timer);
    },
    [flushSessionToNeon]
  );

  const mutateSession = useCallback(
    (sessionId: string, updater: (session: TransferSession) => TransferSession) => {
      setSessions((prev) => {
        let updatedSession: TransferSession | null = null;
        const next = prev.map((ses) => {
          if (ses.id !== sessionId) return ses;
          updatedSession = {
            ...updater(ses),
            updatedAt: new Date().toISOString(),
          };
          return updatedSession;
        });
        if (updatedSession) {
          scheduleSessionSync(updatedSession);
        }
        return next;
      });
    },
    [scheduleSessionSync]
  );

  const createSession = useCallback(
    (options?: { type?: TransferType; title?: string; reference?: string }) => {
      const nowIso = new Date().toISOString();
      const type = options?.type ?? profile.defaultTransferType ?? "stock_in";
      const label = getTransferTypeLabel(type);
      const title =
        options?.title?.trim() || `${label} — ${formatShortDate(nowIso)}`;

      const newSession: TransferSession = {
        id: createId("ses"),
        type,
        title,
        reference: options?.reference?.trim() || "",
        createdAt: nowIso,
        updatedAt: nowIso,
        items: [],
      };

      setSessions((prev) => [newSession, ...prev]);
      setActiveSessionId(newSession.id);
      scheduleSessionSync(newSession);
      toast.success(`Created ${title}`);
      return newSession;
    },
    [profile.defaultTransferType, scheduleSessionSync]
  );

  const updateSessionMeta = useCallback(
    (
      sessionId: string,
      patch: Partial<Pick<TransferSession, "title" | "reference" | "type">>
    ) => {
      mutateSession(sessionId, (ses) => ({
        ...ses,
        ...patch,
      }));
    },
    [mutateSession]
  );

  const deleteSession = useCallback(
    (sessionId: string) => {
      const target = sessions.find((s) => s.id === sessionId);
      if (!target) return;

      setSessions((prev) => {
        const remaining = prev.filter((s) => s.id !== sessionId);
        if (activeSessionId === sessionId) {
          setActiveSessionId(remaining[0]?.id ?? null);
        }
        return remaining;
      });

      if (dbModeRef.current === "neon") {
        fetch(`/api/sessions/${encodeURIComponent(sessionId)}`, {
          method: "DELETE",
        }).catch(() => {});
      }

      toast(`Deleted "${target.title}"`, {
        action: {
          label: "Undo",
          onClick: () => {
            setSessions((prev) => [target, ...prev]);
            setActiveSessionId(target.id);
            scheduleSessionSync(target);
          },
        },
      });
    },
    [sessions, activeSessionId, scheduleSessionSync]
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

      mutateSession(sessionId, (ses) => ({
        ...ses,
        items: [newItem, ...ses.items],
      }));

      return newItem;
    },
    [mutateSession, profile.defaultUnit]
  );

  const updateProductTotal = useCallback(
    (sessionId: string, itemId: string, nextTotal: number) => {
      const safeTotal = Math.max(0, Math.round(nextTotal));
      mutateSession(sessionId, (ses) => ({
        ...ses,
        items: ses.items.map((item) => {
          if (item.id !== itemId) return item;
          const subSum = getSubTotal(item);
          // Main counter never drops below the sum of explicit sub-notes
          const nextBase = Math.max(0, safeTotal - subSum);
          return {
            ...item,
            baseQuantity: nextBase,
            updatedAt: new Date().toISOString(),
          };
        }),
      }));
    },
    [mutateSession]
  );

  const updateProductMeta = useCallback(
    (
      sessionId: string,
      itemId: string,
      patch: Partial<Pick<ProductItem, "name" | "unit" | "sku">>
    ) => {
      mutateSession(sessionId, (ses) => ({
        ...ses,
        items: ses.items.map((item) =>
          item.id === itemId
            ? { ...item, ...patch, updatedAt: new Date().toISOString() }
            : item
        ),
      }));
    },
    [mutateSession]
  );

  const deleteProduct = useCallback(
    (sessionId: string, itemId: string) => {
      const session = sessions.find((s) => s.id === sessionId);
      const removed = session?.items.find((i) => i.id === itemId);
      if (!removed) return;

      mutateSession(sessionId, (ses) => ({
        ...ses,
        items: ses.items.filter((item) => item.id !== itemId),
      }));

      toast(`Removed "${removed.name}"`, {
        action: {
          label: "Undo",
          onClick: () => {
            mutateSession(sessionId, (ses) => ({
              ...ses,
              items: [removed, ...ses.items],
            }));
          },
        },
      });
    },
    [sessions, mutateSession]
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

      mutateSession(sessionId, (ses) => ({
        ...ses,
        items: ses.items.map((item) => {
          if (item.id !== itemId) return item;
          return {
            ...item,
            subItems: [...item.subItems, newSub],
            updatedAt: nowIso,
          };
        }),
      }));
    },
    [mutateSession]
  );

  const updateSubItem = useCallback(
    (
      sessionId: string,
      itemId: string,
      subId: string,
      patch: Partial<Pick<SubItem, "note" | "quantity">>
    ) => {
      mutateSession(sessionId, (ses) => ({
        ...ses,
        items: ses.items.map((item) => {
          if (item.id !== itemId) return item;
          return {
            ...item,
            subItems: item.subItems.map((sub) =>
              sub.id === subId
                ? {
                    ...sub,
                    ...patch,
                    quantity:
                      patch.quantity !== undefined
                        ? Math.max(1, Math.round(patch.quantity))
                        : sub.quantity,
                  }
                : sub
            ),
            updatedAt: new Date().toISOString(),
          };
        }),
      }));
    },
    [mutateSession]
  );

  const deleteSubItem = useCallback(
    (sessionId: string, itemId: string, subId: string) => {
      mutateSession(sessionId, (ses) => ({
        ...ses,
        items: ses.items.map((item) => {
          if (item.id !== itemId) return item;
          return {
            ...item,
            subItems: item.subItems.filter((sub) => sub.id !== subId),
            updatedAt: new Date().toISOString(),
          };
        }),
      }));
    },
    [mutateSession]
  );

  const updateProfile = useCallback((patch: Partial<UserProfile>) => {
    setProfile((prev) => {
      const next: UserProfile = {
        ...prev,
        ...patch,
        updatedAt: new Date().toISOString(),
      };
      try {
        localStorage.setItem(PROFILE_STORAGE_KEY, JSON.stringify(next));
      } catch {
        // Ignore
      }

      setSaveState("saving");
      if (profileTimerRef.current) clearTimeout(profileTimerRef.current);
      profileTimerRef.current = setTimeout(async () => {
        if (dbModeRef.current === "neon") {
          try {
            await fetch("/api/profile", {
              method: "PUT",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify(next),
              keepalive: true,
            });
            setSaveState("saved");
            setLastSavedAt(new Date().toISOString());
          } catch {
            setSaveState("error");
          }
        } else {
          setSaveState("saved");
          setLastSavedAt(new Date().toISOString());
        }
      }, 150);

      return next;
    });
  }, []);

  const importBackup = useCallback(
    (importedSessions: TransferSession[]) => {
      if (!Array.isArray(importedSessions) || importedSessions.length === 0) {
        toast.error("Backup file contains no transfer sessions");
        return;
      }
      setSessions(importedSessions);
      setActiveSessionId(importedSessions[0].id);
      for (const s of importedSessions) {
        scheduleSessionSync(s);
      }
      toast.success(`Restored ${importedSessions.length} transfer databases`);
    },
    [scheduleSessionSync]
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

"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import { backend } from "./backend";
import type { Me } from "./types";

interface Auth {
  me: Me | null;
  /** False until we know whether someone is signed in. */
  ready: boolean;
  refresh: () => Promise<Me | null>;
  savedIds: Set<string>;
  toggleSaved: (listingId: string) => Promise<void>;
}
const Ctx = createContext<Auth | null>(null);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [me, setMe] = useState<Me | null>(null);
  const [ready, setReady] = useState(false);
  const [savedIds, setSavedIds] = useState<Set<string>>(new Set());

  const refresh = useCallback(async () => {
    try {
      const next = await backend.getMe();
      setMe(next);
      setSavedIds(new Set(next ? (await backend.savedListings()).map((l) => l.id) : []));
      return next;
    } catch (e) {
      console.error(e);
      return null;
    } finally {
      setReady(true);
    }
  }, []);

  useEffect(() => {
    void refresh();
    return backend.onAuthChange(() => void refresh());
  }, [refresh]);

  const toggleSaved = useCallback(async (id: string) => {
    const saved = !savedIds.has(id);
    const flip = (on: boolean) =>
      setSavedIds((prev) => {
        const next = new Set(prev);
        if (on) next.add(id);
        else next.delete(id);
        return next;
      });
    flip(saved);
    try {
      await backend.setSaved(id, saved);
    } catch (e) {
      flip(!saved);
      throw e;
    }
  }, [savedIds]);

  const value = useMemo(() => ({ me, ready, refresh, savedIds, toggleSaved }), [me, ready, refresh, savedIds, toggleSaved]);
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useAuth() {
  const ctx = useContext(Ctx);
  if (!ctx) throw new Error("useAuth needs AuthProvider");
  return ctx;
}

/** Only allow in-site paths, so a crafted link can't send people elsewhere after sign-in. */
export const safeNext = (next: string | null) => (next && /^\/(?![/\\])/.test(next) ? next : "/account");
export const errorText = (e: unknown) => (e instanceof Error ? e.message : "Something went wrong. Please try again.");

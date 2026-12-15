"use client";

import { createContext, useCallback, useContext, useEffect, useState } from "react";
import { DEFAULT_FONT, STORAGE_KEY, sanitizeFont, type FontChoice } from "@/lib/fonts";
import { postJson } from "@/lib/client";

export type Me = {
  id: string;
  handle: string;
  displayName: string;
  bio: string;
  email: string | null;
  phone: string | null;
};

type Ctx = {
  me: Me | null;
  loading: boolean;
  font: FontChoice;
  setFont: (f: FontChoice) => void;
  refresh: () => Promise<void>;
};

const AppCtx = createContext<Ctx | null>(null);

export const useApp = () => {
  const c = useContext(AppCtx);
  if (!c) throw new Error("useApp outside Providers");
  return c;
};

export default function Providers({ children }: { children: React.ReactNode }) {
  const [me, setMe] = useState<Me | null>(null);
  const [loading, setLoading] = useState(true);
  const [font, setFontState] = useState<FontChoice>(DEFAULT_FONT);

  const saveLocal = (f: FontChoice) => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(f));
    } catch {}
  };

  const refresh = useCallback(async () => {
    try {
      const r = await fetch("/api/me", { cache: "no-store" });
      const d = await r.json();
      const u = d.user as (Me & { font: FontChoice }) | null;
      if (u) {
        const { font: f, ...rest } = u;
        const clean = sanitizeFont(f);
        setMe(rest);
        setFontState(clean);
        saveLocal(clean);
      } else {
        setMe(null);
      }
    } catch {
      setMe(null);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    try {
      const f = localStorage.getItem(STORAGE_KEY);
      if (f) setFontState(sanitizeFont(JSON.parse(f)));
    } catch {}
    refresh();
  }, [refresh]);

  const setFont = (f: FontChoice) => {
    setFontState(f);
    saveLocal(f);
    if (me) postJson("/api/me", { fontLetter: f.letter, fontSize: f.size }, "PATCH");
  };

  return <AppCtx.Provider value={{ me, loading, font, setFont, refresh }}>{children}</AppCtx.Provider>;
}

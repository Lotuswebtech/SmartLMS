"use client";

import { useCallback, useEffect, useRef, useState } from "react";

export type SaveState = "idle" | "saving" | "saved" | "error";

export function useAutosave(snapshot: string, enabled: boolean, persist: () => Promise<string | undefined>) {
  const saved = useRef(snapshot);
  const persistRef = useRef(persist);
  const [state, setState] = useState<SaveState>("idle");
  const [message, setMessage] = useState<string | null>(null);

  useEffect(() => {
    persistRef.current = persist;
  }, [persist]);

  const saveNow = useCallback(async () => {
    if (!enabled || snapshot === saved.current) {
      return;
    }
    setState("saving");
    const error = await persistRef.current();
    if (error) {
      setState("error");
      setMessage(error);
      return;
    }
    saved.current = snapshot;
    setMessage(null);
    setState("saved");
  }, [enabled, snapshot]);

  useEffect(() => {
    if (snapshot === saved.current) {
      setMessage(null);
      setState((current) => (current === "error" ? "saved" : current));
      return;
    }
    if (!enabled) {
      return;
    }
    const timer = window.setTimeout(() => {
      void saveNow();
    }, 10_000);
    return () => window.clearTimeout(timer);
  }, [enabled, snapshot, saveNow]);

  return { state, message, saveNow };
}

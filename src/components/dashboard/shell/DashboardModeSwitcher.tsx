"use client";

import { useEffect, useRef, useState } from "react";
import type { DashboardMode } from "@/lib/auth/dashboard-mode";

type ModeState = {
  canSwitch: boolean;
  mode: DashboardMode;
};

const STORAGE_KEY = "ras_dashboard_mode_ui";

function readCachedState(): ModeState | null {
  try {
    const raw = sessionStorage.getItem(STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as ModeState;
    if (
      typeof parsed?.canSwitch === "boolean" &&
      (parsed.mode === "pilot" || parsed.mode === "management")
    ) {
      return parsed;
    }
  } catch {
    /* ignore */
  }
  return null;
}

function writeCachedState(state: ModeState) {
  try {
    sessionStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch {
    /* ignore */
  }
}

function clearCachedState() {
  try {
    sessionStorage.removeItem(STORAGE_KEY);
  } catch {
    /* ignore */
  }
}

/**
 * Pilot ↔ Management toggle for officers who also have a PilotProfile.
 * Cookie-only mode change — never signs the user out or touches credentials.
 */
export function DashboardModeSwitcher() {
  const [state, setState] = useState<ModeState | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const switchAbortRef = useRef<AbortController | null>(null);

  useEffect(() => {
    let cancelled = false;
    const ac = new AbortController();

    // Paint last known mode immediately so remounts after switch don't flash empty.
    const cached = readCachedState();
    if (cached?.canSwitch) setState(cached);

    void (async () => {
      try {
        const res = await fetch("/api/account/dashboard-mode", {
          credentials: "same-origin",
          signal: ac.signal,
        });
        if (!res.ok) return;
        const data = (await res.json()) as ModeState & { canSwitch?: boolean };
        if (cancelled) return;
        if (!data.canSwitch) {
          clearCachedState();
          setState({ canSwitch: false, mode: data.mode ?? "management" });
          return;
        }
        const next = { canSwitch: true, mode: data.mode };
        writeCachedState(next);
        setState(next);
      } catch {
        /* keep cached UI if network blips */
      }
    })();

    return () => {
      cancelled = true;
      ac.abort();
    };
  }, []);

  // Re-sync if the tab is focused again (cookie may have changed elsewhere).
  useEffect(() => {
    function onFocus() {
      void (async () => {
        try {
          const res = await fetch("/api/account/dashboard-mode", {
            credentials: "same-origin",
          });
          if (!res.ok) return;
          const data = (await res.json()) as ModeState;
          if (!data.canSwitch) {
            clearCachedState();
            setState({ canSwitch: false, mode: data.mode ?? "management" });
            return;
          }
          const next = { canSwitch: true, mode: data.mode };
          writeCachedState(next);
          setState(next);
        } catch {
          /* ignore */
        }
      })();
    }
    window.addEventListener("focus", onFocus);
    return () => window.removeEventListener("focus", onFocus);
  }, []);

  if (!state?.canSwitch) return null;

  async function switchMode(mode: DashboardMode) {
    if (busy || state?.mode === mode) return;
    setError(null);
    setBusy(true);
    switchAbortRef.current?.abort();
    const ac = new AbortController();
    switchAbortRef.current = ac;

    // Optimistic highlight so the toggle feels instant (still same session).
    setState({ canSwitch: true, mode });
    writeCachedState({ canSwitch: true, mode });

    try {
      const res = await fetch("/api/account/dashboard-mode", {
        method: "POST",
        credentials: "same-origin",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ mode }),
        signal: ac.signal,
      });
      const data = (await res.json().catch(() => null)) as
        | { homeHref?: string; error?: string; mode?: DashboardMode }
        | null;

      if (!res.ok) {
        const reverted: ModeState = {
          canSwitch: true,
          mode: mode === "pilot" ? "management" : "pilot",
        };
        writeCachedState(reverted);
        setState(reverted);
        setError(data?.error ?? "Could not switch role. Try again.");
        setBusy(false);
        return;
      }

      const homeHref =
        data?.homeHref ??
        (mode === "pilot" ? "/dashboard/pilot" : "/dashboard/admin");

      // Full navigation keeps the auth session cookies and remounts the correct
      // dashboard shell. Soft client routing can leave a stale layout briefly.
      window.location.assign(homeHref);
    } catch (err) {
      if ((err as { name?: string } | null)?.name === "AbortError") return;
      const reverted: ModeState = {
        canSwitch: true,
        mode: mode === "pilot" ? "management" : "pilot",
      };
      writeCachedState(reverted);
      setState(reverted);
      setError("Could not switch role. Try again.");
      setBusy(false);
    }
  }

  return (
    <div className="dashboard-mode-switcher-wrap">
      <div
        className="dashboard-mode-switcher"
        role="group"
        aria-label="Switch dashboard role"
      >
        <button
          type="button"
          className={`dashboard-mode-switcher-btn${
            state.mode === "pilot" ? " dashboard-mode-switcher-btn--active" : ""
          }`}
          aria-pressed={state.mode === "pilot"}
          disabled={busy}
          onClick={() => void switchMode("pilot")}
        >
          Pilot
        </button>
        <button
          type="button"
          className={`dashboard-mode-switcher-btn${
            state.mode === "management"
              ? " dashboard-mode-switcher-btn--active"
              : ""
          }`}
          aria-pressed={state.mode === "management"}
          disabled={busy}
          onClick={() => void switchMode("management")}
        >
          Management
        </button>
      </div>
      {error ? (
        <p className="dashboard-mode-switcher-error" role="status">
          {error}
        </p>
      ) : null}
    </div>
  );
}

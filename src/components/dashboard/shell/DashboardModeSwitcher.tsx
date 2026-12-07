"use client";

import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";

type ModeState = {
  canSwitch: boolean;
  mode: "pilot" | "management";
};

export function DashboardModeSwitcher() {
  const router = useRouter();
  const [state, setState] = useState<ModeState | null>(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    let cancelled = false;
    void (async () => {
      try {
        const res = await fetch("/api/account/dashboard-mode");
        if (!res.ok) return;
        const data = (await res.json()) as ModeState;
        if (!cancelled) setState(data);
      } catch {
        /* ignore */
      }
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  if (!state?.canSwitch) return null;

  async function switchMode(mode: "pilot" | "management") {
    if (busy || state?.mode === mode) return;
    setBusy(true);
    try {
      const res = await fetch("/api/account/dashboard-mode", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ mode }),
      });
      const data = (await res.json()) as { homeHref?: string; error?: string };
      if (!res.ok) {
        setBusy(false);
        return;
      }
      setState({ canSwitch: true, mode });
      router.push(data.homeHref ?? (mode === "pilot" ? "/dashboard/pilot" : "/dashboard/admin"));
      router.refresh();
    } catch {
      setBusy(false);
    }
  }

  return (
    <div className="dashboard-mode-switcher" role="group" aria-label="Dashboard role">
      <button
        type="button"
        className={`dashboard-mode-switcher-btn${
          state.mode === "pilot" ? " dashboard-mode-switcher-btn--active" : ""
        }`}
        disabled={busy}
        onClick={() => void switchMode("pilot")}
      >
        Pilot
      </button>
      <button
        type="button"
        className={`dashboard-mode-switcher-btn${
          state.mode === "management" ? " dashboard-mode-switcher-btn--active" : ""
        }`}
        disabled={busy}
        onClick={() => void switchMode("management")}
      >
        Management
      </button>
    </div>
  );
}

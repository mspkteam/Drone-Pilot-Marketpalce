"use client";

import { useCallback, useEffect, useState } from "react";
import { Button } from "@/components/ui/Button";

type Status = {
  email: string;
  enabled: boolean;
  enforced: boolean;
  mustEnroll: boolean;
  pendingSetup: boolean;
  backupCodesRemaining: number;
  stepUpMode?: "totp" | "password";
};

type EnrollPreview = {
  secret: string;
  qrDataUrl: string;
};

export function AccountTwoFactorPanel({
  apiPath = "/api/account/2fa",
  title = "Authenticator app (TOTP)",
}: {
  apiPath?: string;
  title?: string;
}) {
  const [status, setStatus] = useState<Status | null>(null);
  const [enroll, setEnroll] = useState<EnrollPreview | null>(null);
  const [token, setToken] = useState("");
  const [backupCodes, setBackupCodes] = useState<string[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const load = useCallback(async () => {
    const res = await fetch(apiPath);
    const data = await res.json();
    if (!res.ok) {
      setError(data.error ?? "Could not load 2FA status.");
      return;
    }
    setStatus(data.status as Status);
  }, [apiPath]);

  useEffect(() => {
    void load();
  }, [load]);

  async function startEnroll() {
    setBusy(true);
    setError(null);
    setMessage(null);
    setBackupCodes(null);
    try {
      const res = await fetch(apiPath, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "start" }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error ?? "Could not start enrollment.");
        return;
      }
      setEnroll({ secret: data.secret, qrDataUrl: data.qrDataUrl });
      setToken("");
      await load();
    } finally {
      setBusy(false);
    }
  }

  async function confirmEnroll() {
    setBusy(true);
    setError(null);
    setMessage(null);
    try {
      const res = await fetch(apiPath, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "confirm", token }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error ?? "Could not confirm enrollment.");
        return;
      }
      setBackupCodes(data.backupCodes as string[]);
      setEnroll(null);
      setToken("");
      setMessage("Authenticator 2FA is enabled. Store backup codes offline.");
      await load();
    } finally {
      setBusy(false);
    }
  }

  async function disable() {
    setBusy(true);
    setError(null);
    setMessage(null);
    try {
      const res = await fetch(apiPath, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "disable", token }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error ?? "Could not disable 2FA.");
        return;
      }
      setToken("");
      setBackupCodes(null);
      setEnroll(null);
      setMessage("Authenticator 2FA disabled.");
      await load();
    } finally {
      setBusy(false);
    }
  }

  if (!status) {
    return <p className="ras-help">Loading security status…</p>;
  }

  return (
    <div className="space-y-6">
      {status.mustEnroll ? (
        <p className="ras-alert ras-alert--danger" role="alert">
          Platform policy requires authenticator 2FA. Enroll below to continue.
        </p>
      ) : null}
      {error ? (
        <p className="ras-alert ras-alert--danger" role="alert">
          {error}
        </p>
      ) : null}
      {message ? (
        <p className="ras-help" role="status">
          {message}
        </p>
      ) : null}

      <section className="rounded-lg border border-[var(--color-border)] p-4">
        <h2 className="text-sm font-semibold tracking-wide text-[var(--color-text)]">
          {title}
        </h2>
        <p className="ras-help mt-1">
          Status:{" "}
          <strong>{status.enabled ? "Enabled" : "Not enabled"}</strong>
          {status.enforced ? " · Required by platform policy" : null}
          {status.enabled
            ? ` · ${status.backupCodesRemaining} backup code(s) left`
            : null}
        </p>
        <p className="ras-help mt-2 text-xs">
          When enabled, login and Pay now ask for your authenticator code. If
          not enabled, Pay now asks you to re-enter your password.
        </p>

        {!status.enabled && !enroll ? (
          <Button
            type="button"
            className="mt-4"
            disabled={busy}
            onClick={() => void startEnroll()}
          >
            {busy ? "Starting…" : "Set up authenticator"}
          </Button>
        ) : null}

        {enroll ? (
          <div className="mt-4 space-y-4">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={enroll.qrDataUrl}
              alt="Authenticator QR code"
              width={200}
              height={200}
              className="rounded border border-[var(--color-border)] bg-white p-2"
            />
            <p className="ras-help break-all text-xs">
              Manual secret: <code>{enroll.secret}</code>
            </p>
            <div>
              <label
                htmlFor="confirm-totp"
                className="block text-sm font-medium text-[var(--color-text)]"
              >
                Enter code from app to confirm
              </label>
              <input
                id="confirm-totp"
                className="ras-input mt-1"
                value={token}
                onChange={(e) => setToken(e.target.value)}
                inputMode="numeric"
                autoComplete="one-time-code"
                placeholder="6-digit code"
              />
            </div>
            <Button
              type="button"
              disabled={busy || token.trim().length < 6}
              onClick={() => void confirmEnroll()}
            >
              {busy ? "Confirming…" : "Confirm and enable"}
            </Button>
          </div>
        ) : null}

        {status.enabled ? (
          <div className="mt-4 space-y-3">
            <div>
              <label
                htmlFor="disable-totp"
                className="block text-sm font-medium text-[var(--color-text)]"
              >
                Code to disable 2FA
              </label>
              <input
                id="disable-totp"
                className="ras-input mt-1"
                value={token}
                onChange={(e) => setToken(e.target.value)}
                placeholder="Authenticator or backup code"
              />
            </div>
            <Button
              type="button"
              variant="secondary"
              disabled={busy || !token.trim()}
              onClick={() => void disable()}
            >
              {busy ? "Disabling…" : "Disable 2FA"}
            </Button>
          </div>
        ) : null}
      </section>

      {backupCodes ? (
        <section className="rounded-lg border border-[var(--color-border)] p-4">
          <h2 className="text-sm font-semibold tracking-wide text-[var(--color-text)]">
            Backup codes (shown once)
          </h2>
          <p className="ras-help mt-1">
            Store these offline. Each code works once if you lose your
            authenticator.
          </p>
          <ul className="mt-3 grid gap-1 font-mono text-sm">
            {backupCodes.map((code) => (
              <li key={code}>{code}</li>
            ))}
          </ul>
        </section>
      ) : null}
    </div>
  );
}

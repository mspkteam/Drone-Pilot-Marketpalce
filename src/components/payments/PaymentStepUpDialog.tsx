"use client";

import { useEffect, useState } from "react";
import { Button } from "@/components/ui/Button";
import { PasswordField } from "@/components/ui/PasswordField";

export type PaymentStepUpPayload = {
  password?: string;
  totp?: string;
};

type Mode = "password" | "totp";

/**
 * Confirms identity before starting Stripe Checkout (password or TOTP).
 */
export function PaymentStepUpDialog({
  open,
  onClose,
  onConfirm,
  busy,
}: {
  open: boolean;
  onClose: () => void;
  onConfirm: (payload: PaymentStepUpPayload) => void | Promise<void>;
  busy?: boolean;
}) {
  const [mode, setMode] = useState<Mode>("password");
  const [password, setPassword] = useState("");
  const [totp, setTotp] = useState("");
  const [loadingMode, setLoadingMode] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!open) return;
    setPassword("");
    setTotp("");
    setError(null);
    setLoadingMode(true);
    void fetch("/api/account/2fa")
      .then((r) => r.json())
      .then((data) => {
        const next =
          data?.status?.stepUpMode === "totp" || data?.status?.enabled
            ? "totp"
            : "password";
        setMode(next);
      })
      .catch(() => setMode("password"))
      .finally(() => setLoadingMode(false));
  }, [open]);

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="payment-stepup-title"
    >
      <div className="w-full max-w-md rounded-lg border border-[var(--color-border)] bg-[var(--color-surface,#111)] p-5 shadow-xl">
        <h2
          id="payment-stepup-title"
          className="text-lg font-semibold text-[var(--color-text)]"
        >
          Confirm before paying
        </h2>
        <p className="ras-help mt-2">
          {mode === "totp"
            ? "Enter your authenticator code to start Checkout."
            : "Re-enter your account password to start Checkout."}
        </p>

        {loadingMode ? (
          <p className="ras-help mt-4">Loading…</p>
        ) : (
          <form
            className="mt-4 space-y-4"
            onSubmit={(e) => {
              e.preventDefault();
              setError(null);
              void onConfirm(
                mode === "totp" ? { totp: totp.trim() } : { password },
              );
            }}
          >
            {error ? (
              <p className="ras-alert ras-alert--danger" role="alert">
                {error}
              </p>
            ) : null}

            {mode === "totp" ? (
              <div>
                <label
                  htmlFor="pay-totp"
                  className="block text-sm font-medium text-[var(--color-text)]"
                >
                  Authenticator code
                </label>
                <input
                  id="pay-totp"
                  className="ras-input mt-1"
                  value={totp}
                  onChange={(e) => setTotp(e.target.value)}
                  autoComplete="one-time-code"
                  inputMode="numeric"
                  required
                  autoFocus
                  placeholder="6-digit code"
                />
              </div>
            ) : (
              <PasswordField
                id="pay-password"
                name="password"
                label="Password"
                autoComplete="current-password"
                required
                value={password}
                onChange={setPassword}
                labelClassName="block text-sm font-medium text-[var(--color-text)]"
                inputClassName="ras-input mt-1"
              />
            )}

            <div className="flex gap-2 pt-2">
              <Button type="submit" className="flex-1" disabled={busy}>
                {busy ? "Checking…" : "Continue to payment"}
              </Button>
              <Button
                type="button"
                variant="secondary"
                disabled={busy}
                onClick={onClose}
              >
                Cancel
              </Button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}

/** Apply server step-up error into dialog state. */
export function stepUpErrorMessage(data: {
  error?: string;
  code?: string;
}): string {
  return data.error ?? "Could not verify identity.";
}

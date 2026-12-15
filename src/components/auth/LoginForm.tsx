"use client";

import { getSession, signIn } from "next-auth/react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useEffect, useState } from "react";
import { Button } from "@/components/ui/Button";
import { PasswordField } from "@/components/ui/PasswordField";
import { resolvePostLoginRedirect } from "@/lib/auth/permissions";
import { marketingSiteHref } from "@/lib/marketing/site-url";
import type { UserRole } from "@/types/roles";

const inputCls = "ras-input mt-1";

function errorCode(result: { error?: string | null; code?: string } | undefined) {
  if (!result) return "";
  return String(result.code ?? result.error ?? "").toLowerCase();
}

export function LoginForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const callbackUrl = searchParams.get("callbackUrl");

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [totp, setTotp] = useState("");
  const [needsTotp, setNeedsTotp] = useState(false);
  const [emailError, setEmailError] = useState<string | null>(null);
  const [passwordError, setPasswordError] = useState<string | null>(null);
  const [totpError, setTotpError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [needsVerify, setNeedsVerify] = useState(false);
  const [resendBusy, setResendBusy] = useState(false);
  const [resendMsg, setResendMsg] = useState<string | null>(null);

  function clearFieldErrors() {
    setEmailError(null);
    setPasswordError(null);
    setTotpError(null);
  }

  useEffect(() => {
    const prefillEmail = searchParams.get("email");
    const prefillPassword = searchParams.get("password");
    if (prefillEmail) setEmail(prefillEmail);
    if (prefillPassword) setPassword(prefillPassword);
    if (searchParams.get("reset") === "1") {
      setResendMsg("Password updated. Sign in with your new password.");
    }
    if (searchParams.get("deleted") === "1") {
      setResendMsg("Account deleted. You can create a new account when registration is open.");
    }
  }, [searchParams]);

  async function finishLogin() {
    const session = await getSession();
    const role = session?.user?.role as UserRole | undefined;
    const destination = role
      ? resolvePostLoginRedirect(role, callbackUrl)
      : "/login";
    router.push(destination);
    router.refresh();
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    clearFieldErrors();
    setNeedsVerify(false);
    setResendMsg(null);
    setLoading(true);

    const result = await signIn("credentials", {
      email,
      password,
      ...(needsTotp ? { totp } : {}),
      redirect: false,
    });

    setLoading(false);

    if (result?.error) {
      const code = errorCode(result as { error?: string; code?: string });
      if (code.includes("totp_required")) {
        setNeedsTotp(true);
        clearFieldErrors();
        setResendMsg("Enter the 6-digit code from your authenticator app.");
        return;
      }
      if (code.includes("totp_invalid")) {
        setNeedsTotp(true);
        setTotpError("Invalid authenticator or backup code.");
        return;
      }
      if (code.includes("email_not_verified")) {
        setNeedsVerify(true);
        setNeedsTotp(false);
        setEmailError(
          "Confirm your email before logging in. Check your inbox for the verification link.",
        );
        return;
      }
      if (code.includes("account_locked")) {
        setNeedsTotp(false);
        setEmailError(
          "This account is temporarily locked after too many failed sign-in attempts. Try again later or contact support.",
        );
        return;
      }
      if (needsTotp) {
        setTotpError("Invalid authenticator or backup code.");
      } else {
        setEmailError("Check this email.");
        setPasswordError("Invalid email or password.");
      }
      return;
    }

    await finishLogin();
  }

  async function handleResend() {
    setResendBusy(true);
    setResendMsg(null);
    try {
      const res = await fetch("/api/auth/resend-verification", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email }),
      });
      const data = await res.json();
      setResendMsg(
        res.ok
          ? (data.message ?? "If an unverified account exists, a new link was sent.")
          : (data.error ?? "Could not resend."),
      );
    } catch {
      setResendMsg("Could not resend.");
    } finally {
      setResendBusy(false);
    }
  }

  return (
    <div className="ras-auth-card">
      <p className="ras-panel-title">Account</p>
      <h1 className="ras-panel-heading mt-2">Log in</h1>
      <p className="ras-help">
        {needsTotp
          ? "Two-factor authentication is enabled for this account. Enter your authenticator code."
          : "Access your pilot, client, or admin dashboard."}
      </p>

      <form method="post" onSubmit={handleSubmit} className="mt-8 space-y-4">
        {resendMsg ? (
          <p className="ras-help" role="status">
            {resendMsg}
          </p>
        ) : null}

        {!needsTotp ? (
          <>
            <div className="ras-field">
              <label
                htmlFor="email"
                className="block text-sm font-medium text-[var(--color-text)]"
              >
                Email
              </label>
              <input
                id="email"
                name="email"
                type="email"
                autoComplete="email"
                required
                value={email}
                onChange={(e) => {
                  setEmail(e.target.value);
                  setEmailError(null);
                }}
                aria-invalid={emailError ? true : undefined}
                className={`${inputCls}${emailError ? " ras-input--invalid" : ""}`}
              />
              {emailError ? (
                <p className="ras-field-error" role="alert">
                  {emailError}
                </p>
              ) : null}
            </div>

            <PasswordField
              id="password"
              name="password"
              label="Password"
              autoComplete="current-password"
              required
              value={password}
              onChange={(value) => {
                setPassword(value);
                setPasswordError(null);
              }}
              error={passwordError}
              labelClassName="block text-sm font-medium text-[var(--color-text)]"
              inputClassName={inputCls}
            />

            <p className="text-right text-sm">
              <Link href="/forgot-password" className="ras-link">
                Forgot password?
              </Link>
            </p>
          </>
        ) : (
          <div className="ras-field">
            <label
              htmlFor="totp"
              className="block text-sm font-medium text-[var(--color-text)]"
            >
              Authenticator code
            </label>
            <input
              id="totp"
              name="totp"
              type="text"
              inputMode="numeric"
              autoComplete="one-time-code"
              required
              value={totp}
              onChange={(e) => {
                setTotp(e.target.value);
                setTotpError(null);
              }}
              aria-invalid={totpError ? true : undefined}
              className={`${inputCls}${totpError ? " ras-input--invalid" : ""}`}
              placeholder="6-digit code or backup code"
              autoFocus
            />
            {totpError ? (
              <p className="ras-field-error" role="alert">
                {totpError}
              </p>
            ) : null}
            <button
              type="button"
              className="ras-link mt-2 text-sm"
              onClick={() => {
                setNeedsTotp(false);
                setTotp("");
                clearFieldErrors();
                setResendMsg(null);
              }}
            >
              Back to email and password
            </button>
          </div>
        )}

        <Button type="submit" className="w-full" disabled={loading}>
          {loading
            ? "Signing in…"
            : needsTotp
              ? "Verify and continue"
              : "Log in"}
        </Button>

        {needsVerify ? (
          <Button
            type="button"
            variant="secondary"
            className="w-full"
            disabled={resendBusy || !email}
            onClick={handleResend}
          >
            {resendBusy ? "Sending…" : "Resend confirmation email"}
          </Button>
        ) : null}
      </form>

      {!needsTotp ? (
        <p className="mt-6 text-center text-sm ras-muted">
          No account?{" "}
          <a href={marketingSiteHref("/")} className="ras-link">
            Join the waitlist
          </a>
          {" · "}
          <Link href="/register" className="ras-link">
            Register
          </Link>
        </p>
      ) : null}
    </div>
  );
}

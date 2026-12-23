"use client";

import Link from "next/link";
import { useState } from "react";
import { Button } from "@/components/ui/Button";
import { TERMS_LAST_UPDATED, TERMS_VERSION } from "@/lib/marketing/terms-content";

export function AcceptTermsForm() {
  const [acceptedTerms, setAcceptedTerms] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!acceptedTerms) {
      setError("You must accept the Terms and Conditions to continue.");
      return;
    }

    setLoading(true);
    setError(null);
    try {
      const res = await fetch("/api/auth/accept-terms", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ acceptedTerms: true }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error ?? "Could not record Terms acceptance.");
        return;
      }
      window.location.href = data.redirectTo ?? "/dashboard";
    } catch {
      setError("Could not record Terms acceptance.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="ras-auth-card">
      <p className="ras-panel-title">Terms</p>
      <h1 className="ras-panel-heading mt-2">Accept Terms and Conditions</h1>
      <p className="ras-help">
        Please review and accept the current Terms (version {TERMS_VERSION},
        updated {TERMS_LAST_UPDATED}) to continue using the platform.
      </p>

      <form onSubmit={(e) => void handleSubmit(e)} className="mt-8 space-y-5">
        <label
          htmlFor="accept-terms"
          className="flex items-start gap-2 text-sm text-[var(--color-text)]"
        >
          <input
            id="accept-terms"
            name="acceptedTerms"
            type="checkbox"
            checked={acceptedTerms}
            onChange={(e) => {
              setAcceptedTerms(e.target.checked);
              setError(null);
            }}
            className="mt-1"
            required
          />
          <span>
            I have read and agree to the{" "}
            <Link href="/terms" className="ras-link" target="_blank">
              Terms and Conditions
            </Link>
            .
          </span>
        </label>
        {error ? (
          <p className="ras-field-error" role="alert">
            {error}
          </p>
        ) : null}
        <Button type="submit" className="w-full" disabled={loading}>
          {loading ? "Saving…" : "Accept and continue"}
        </Button>
      </form>
    </div>
  );
}

"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { Button } from "@/components/ui/Button";

type RegisterStripeChoiceProps = {
  email: string;
};

/**
 * Post-register step for pilots: connect Stripe now (Payouts) or continue later.
 * Register itself stays email / password / role only (ADR-010).
 */
export function RegisterStripeChoice({ email }: RegisterStripeChoiceProps) {
  const router = useRouter();
  const [busy, setBusy] = useState<"now" | "later" | null>(null);

  function goNow() {
    setBusy("now");
    router.push("/dashboard/pilot/payouts?setup=1");
  }

  function goLater() {
    setBusy("later");
    router.push("/dashboard/pilot");
  }

  return (
    <div className="ras-auth-card">
      <p className="ras-panel-title">Payouts</p>
      <h1 className="ras-panel-heading mt-2">Connect Stripe?</h1>
      <p className="ras-help mt-3">
        Pilots receive job earnings through <strong>Stripe</strong> only. You can
        finish Connect setup now in your dashboard (embedded — no redirect), or
        do it later under <strong>Payouts</strong>.
      </p>
      <p className="mt-2 text-sm text-[var(--color-text)]">
        Signed in as <strong>{email}</strong>
      </p>

      <div className="mt-8 flex flex-col gap-3">
        <Button
          type="button"
          className="w-full"
          disabled={busy !== null}
          onClick={goNow}
        >
          {busy === "now" ? "Opening payouts…" : "Connect Stripe now"}
        </Button>
        <Button
          type="button"
          variant="secondary"
          className="w-full"
          disabled={busy !== null}
          onClick={goLater}
        >
          {busy === "later" ? "Continuing…" : "I’ll do this later"}
        </Button>
      </div>

      <p className="mt-6 text-center text-sm ras-muted">
        You can always open{" "}
        <Link href="/dashboard/pilot/payouts" className="ras-link">
          Payouts
        </Link>{" "}
        to select Stripe and complete setup.
      </p>
    </div>
  );
}

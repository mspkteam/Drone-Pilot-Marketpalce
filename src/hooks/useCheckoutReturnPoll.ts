"use client";

import { useEffect, useRef, useState } from "react";
import {
  checkoutReturnBanner,
  clearCheckoutReturnParams,
  parseCheckoutReturn,
  pollUntilReady,
  type CheckoutReturnState,
} from "@/lib/payments/checkout-return";

type Options<T> = {
  load: () => Promise<T>;
  /** Return true when webhook fulfillment is visible for this return kind. */
  isReady: (value: T, state: CheckoutReturnState) => boolean;
  onUpdate?: (value: T) => void;
  attempts?: number;
  intervalMs?: number;
};

const CHECKOUT_RETURN_STORAGE_KEY = "ras_checkout_return";
const SUCCESS_BANNER_MIN_MS = 8000;

/**
 * On Stripe Checkout return (?checkout=success etc.), show a banner and poll
 * until fulfillment is visible (or attempts run out).
 * Persists return state across Strict Mode remounts so the success message
 * does not vanish after query params are cleared.
 */
export function useCheckoutReturnPoll<T>(options: Options<T>) {
  const [banner, setBanner] = useState<string | null>(null);
  const [bannerTone, setBannerTone] = useState<"ok" | "error">("ok");
  const [polling, setPolling] = useState(false);
  const optionsRef = useRef(options);
  const successShownAtRef = useRef<number | null>(null);

  useEffect(() => {
    optionsRef.current = options;
  }, [options]);

  useEffect(() => {
    let state = parseCheckoutReturn(window.location.search);
    if (state) {
      try {
        sessionStorage.setItem(CHECKOUT_RETURN_STORAGE_KEY, JSON.stringify(state));
      } catch {
        /* private mode */
      }
      clearCheckoutReturnParams();
    } else {
      try {
        const raw = sessionStorage.getItem(CHECKOUT_RETURN_STORAGE_KEY);
        if (raw) {
          state = JSON.parse(raw) as CheckoutReturnState;
        }
      } catch {
        state = null;
      }
    }
    if (!state) return;

    const controller = new AbortController();
    setBanner(checkoutReturnBanner(state));
    setBannerTone(state.outcome === "cancelled" ? "error" : "ok");

    if (state.outcome === "cancelled") {
      try {
        sessionStorage.removeItem(CHECKOUT_RETURN_STORAGE_KEY);
      } catch {
        /* ignore */
      }
      return () => controller.abort();
    }

    setPolling(true);
    void (async () => {
      try {
        const value = await pollUntilReady({
          load: optionsRef.current.load,
          isReady: (v) => optionsRef.current.isReady(v, state),
          attempts: optionsRef.current.attempts,
          intervalMs: optionsRef.current.intervalMs,
          signal: controller.signal,
        });
        if (controller.signal.aborted) return;
        optionsRef.current.onUpdate?.(value);
        const settled = optionsRef.current.isReady(value, state)
          ? successSettledMessage(state)
          : "Payment received. Status may take a few more seconds — refresh if it has not updated.";
        setBanner(settled);
        successShownAtRef.current = Date.now();
        // Hold the confirmation on screen so it is readable after polling settles.
        await new Promise((r) => setTimeout(r, SUCCESS_BANNER_MIN_MS));
        if (controller.signal.aborted) return;
        try {
          sessionStorage.removeItem(CHECKOUT_RETURN_STORAGE_KEY);
        } catch {
          /* ignore */
        }
      } catch {
        if (!controller.signal.aborted) {
          setBannerTone("error");
          setBanner(
            "Payment may have succeeded, but status refresh failed. Reload the page.",
          );
        }
      } finally {
        if (!controller.signal.aborted) setPolling(false);
      }
    })();

    return () => controller.abort();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return { banner, bannerTone, polling, setBanner, setBannerTone };
}

function successSettledMessage(state: CheckoutReturnState): string {
  switch (state.kind) {
    case "setup":
      return "Card saved successfully.";
    case "payment":
      return "Escrow funded. Payment is now held.";
    case "change_order":
      return "Change order charged. Booking totals updated.";
    case "checkout":
    default:
      return "Payment confirmed. Status is up to date.";
  }
}

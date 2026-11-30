"use client";

import { useCallback, useState } from "react";

export type EmbeddedCheckoutPayload = {
  clientSecret?: string;
  publishableKey?: string;
  sessionId?: string;
  checkoutUrl?: string;
};

/**
 * Holds in-page Embedded Checkout secrets. Prefer clientSecret; never follow hosted checkoutUrl.
 */
export function useEmbeddedCheckout() {
  const [clientSecret, setClientSecret] = useState<string | null>(null);
  const [publishableKey, setPublishableKey] = useState<string | null>(null);
  const [sessionId, setSessionId] = useState<string | null>(null);

  const openFromResponse = useCallback((data: EmbeddedCheckoutPayload) => {
    if (data.clientSecret && data.publishableKey) {
      setClientSecret(data.clientSecret);
      setPublishableKey(data.publishableKey);
      setSessionId(data.sessionId?.startsWith("cs_") ? data.sessionId : null);
      return true;
    }
    return false;
  }, []);

  const close = useCallback(() => {
    setClientSecret(null);
    setPublishableKey(null);
    setSessionId(null);
  }, []);

  return {
    clientSecret,
    publishableKey,
    sessionId,
    open: Boolean(clientSecret && publishableKey),
    openFromResponse,
    close,
  };
}

"use client";

import { useCallback, useEffect, useState } from "react";

const BOTTOM_TOLERANCE_PX = 24;

/**
 * Requires the user to scroll a terms body to the bottom before acceptance.
 * Resets whenever `open` becomes true.
 */
export function useTermsScrollGate(open: boolean) {
  const [reachedBottom, setReachedBottom] = useState(false);

  useEffect(() => {
    if (open) setReachedBottom(false);
  }, [open]);

  const onScrollBody = useCallback((event: React.UIEvent<HTMLElement>) => {
    const el = event.currentTarget;
    const remaining = el.scrollHeight - el.scrollTop - el.clientHeight;
    if (remaining <= BOTTOM_TOLERANCE_PX) {
      setReachedBottom(true);
    }
  }, []);

  const bodyRef = useCallback(
    (node: HTMLElement | null) => {
      if (!node || !open) return;
      // Short content that doesn't scroll still counts as read.
      if (node.scrollHeight <= node.clientHeight + BOTTOM_TOLERANCE_PX) {
        setReachedBottom(true);
      }
    },
    [open],
  );

  return { reachedBottom, onScrollBody, bodyRef };
}

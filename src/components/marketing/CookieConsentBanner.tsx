"use client";

import Link from "next/link";
import { useEffect, useState } from "react";

const STORAGE_KEY = "ras-cookie-consent-v1";

type ConsentValue = "accepted" | "essential";

export function CookieConsentBanner() {
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    try {
      const stored = window.localStorage.getItem(STORAGE_KEY);
      if (stored !== "accepted" && stored !== "essential") {
        setVisible(true);
      }
    } catch {
      setVisible(true);
    }
  }, []);

  function save(value: ConsentValue) {
    try {
      window.localStorage.setItem(STORAGE_KEY, value);
    } catch {
      /* ignore quota / private mode */
    }
    setVisible(false);
  }

  if (!visible) return null;

  return (
    <div className="ras-cookie-banner" role="dialog" aria-label="Cookie preferences">
      <div className="ras-cookie-banner-inner">
        <p className="ras-cookie-banner-copy">
          We use essential cookies to run the marketplace and optional analytics
          cookies when configured. See our{" "}
          <Link href="/cookies" className="ras-cookie-banner-link">
            Cookie Policy
          </Link>
          .
        </p>
        <div className="ras-cookie-banner-actions">
          <button
            type="button"
            className="ras-cookie-banner-btn ras-cookie-banner-btn-ghost"
            onClick={() => save("essential")}
          >
            Essential only
          </button>
          <button
            type="button"
            className="ras-cookie-banner-btn ras-cookie-banner-btn-primary"
            onClick={() => save("accepted")}
          >
            Accept
          </button>
        </div>
      </div>
    </div>
  );
}

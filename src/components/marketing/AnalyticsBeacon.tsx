"use client";

import Script from "next/script";
import { useEffect, useState } from "react";

const STORAGE_KEY = "ras-cookie-consent-v1";
const GA_ID = process.env.NEXT_PUBLIC_GA_MEASUREMENT_ID?.trim() || "";

/**
 * Loads Google Analytics only when a measurement ID is set and the visitor
 * accepted optional cookies. No-op when analytics is unset.
 */
export function AnalyticsBeacon() {
  const [allowed, setAllowed] = useState(false);

  useEffect(() => {
    if (!GA_ID) return;
    try {
      setAllowed(window.localStorage.getItem(STORAGE_KEY) === "accepted");
    } catch {
      setAllowed(false);
    }

    function onStorage(event: StorageEvent) {
      if (event.key === STORAGE_KEY) {
        setAllowed(event.newValue === "accepted");
      }
    }
    window.addEventListener("storage", onStorage);
    return () => window.removeEventListener("storage", onStorage);
  }, []);

  if (!GA_ID || !allowed) return null;

  return (
    <>
      <Script
        src={`https://www.googletagmanager.com/gtag/js?id=${GA_ID}`}
        strategy="afterInteractive"
      />
      <Script id="ras-ga" strategy="afterInteractive">
        {`window.dataLayer=window.dataLayer||[];function gtag(){dataLayer.push(arguments);}gtag('js',new Date());gtag('config','${GA_ID}',{anonymize_ip:true});`}
      </Script>
    </>
  );
}

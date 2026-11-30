import type { Metadata, Viewport } from "next";
import { Inter, Geist_Mono } from "next/font/google";
import { AnalyticsBeacon } from "@/components/marketing/AnalyticsBeacon";
import { CookieConsentBanner } from "@/components/marketing/CookieConsentBanner";
import { SessionProvider } from "@/components/providers/SessionProvider";
import { SupportChatWidgetLoader } from "@/components/support/SupportChatWidgetLoader";
import { homeAssets } from "@/lib/marketing/home-assets";
import { getAppBaseUrl } from "@/lib/stripe/client";
import "./globals.css";

const inter = Inter({
  variable: "--font-inter",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  metadataBase: new URL(getAppBaseUrl()),
  title: {
    default: "Remote Air Service",
    template: "%s | Remote Air Service",
  },
  description:
    "Connect licensed drone pilots with clients for aerial video, surveys, inspections, and professional drone services.",
  openGraph: {
    type: "website",
    siteName: "Remote Air Service",
    title: "Remote Air Service",
    description:
      "Connect licensed drone pilots with clients for aerial video, surveys, inspections, and professional drone services.",
  },
  twitter: {
    card: "summary_large_image",
    title: "Remote Air Service",
    description:
      "Connect licensed drone pilots with clients for aerial video, surveys, inspections, and professional drone services.",
  },
  icons: {
    icon: homeAssets.favicon,
    apple: homeAssets.favicon,
  },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  themeColor: "#0a0a0a",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="en"
      className={`${inter.variable} ${geistMono.variable} h-full`}
      suppressHydrationWarning
    >
      <body
        className="min-h-full flex flex-col antialiased"
        suppressHydrationWarning
      >
        <SessionProvider>
          {children}
          <SupportChatWidgetLoader />
          <CookieConsentBanner />
          <AnalyticsBeacon />
        </SessionProvider>
      </body>
    </html>
  );
}

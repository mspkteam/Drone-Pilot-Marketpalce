import type { MetadataRoute } from "next";
import { getAppBaseUrl } from "@/lib/stripe/client";

const MARKETING_PATHS = [
  "/",
  "/about",
  "/contact",
  "/cookies",
  "/for-clients",
  "/for-pilots",
  "/how-it-works",
  "/pricing",
  "/privacy",
  "/terms",
  "/safety",
  "/resources",
  "/reputation",
  "/pilots",
  "/captains-club",
  "/jobs",
  "/waitlist",
] as const;

export default function sitemap(): MetadataRoute.Sitemap {
  const base = getAppBaseUrl();
  const lastModified = new Date();

  return MARKETING_PATHS.map((path) => ({
    url: path === "/" ? base : `${base}${path}`,
    lastModified,
    changeFrequency: path === "/" ? "daily" : "weekly",
    priority: path === "/" ? 1 : path === "/pricing" || path === "/pilots" ? 0.9 : 0.7,
  }));
}

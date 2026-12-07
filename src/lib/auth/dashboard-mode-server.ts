import "server-only";

import { cookies } from "next/headers";
import { DASHBOARD_MODE_COOKIE } from "@/lib/auth/dashboard-mode";

export async function readDashboardModeCookie(): Promise<string | null> {
  try {
    const jar = await cookies();
    return jar.get(DASHBOARD_MODE_COOKIE)?.value ?? null;
  } catch {
    return null;
  }
}

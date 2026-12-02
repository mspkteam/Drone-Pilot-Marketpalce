"use client";

import { usePathname, useRouter } from "next/navigation";
import { useEffect } from "react";

/**
 * When platform policy requires admin 2FA and the user has not enrolled,
 * keep them on /dashboard/admin/security until setup is complete.
 */
export function Admin2faEnrollmentGate({
  mustEnroll,
  children,
}: {
  mustEnroll: boolean;
  children: React.ReactNode;
}) {
  const pathname = usePathname();
  const router = useRouter();

  useEffect(() => {
    if (!mustEnroll) return;
    if (pathname.startsWith("/dashboard/admin/security")) return;
    router.replace("/dashboard/admin/security");
  }, [mustEnroll, pathname, router]);

  if (mustEnroll && !pathname.startsWith("/dashboard/admin/security")) {
    return (
      <p className="ras-help p-6">
        Authenticator 2FA is required. Redirecting to setup…
      </p>
    );
  }

  return children;
}

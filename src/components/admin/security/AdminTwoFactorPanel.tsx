"use client";

import { AccountTwoFactorPanel } from "@/components/account/AccountTwoFactorPanel";

/** Admin security page — same TOTP enroll UI, admin API path + enforcement copy. */
export function AdminTwoFactorPanel() {
  return (
    <AccountTwoFactorPanel
      apiPath="/api/admin/security/2fa"
      title="Authenticator app (required for admins)"
    />
  );
}

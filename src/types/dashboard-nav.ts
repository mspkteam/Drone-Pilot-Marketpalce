export type DashboardNavIconId =
  | "dashboard"
  | "marketplace"
  | "locked-jobs"
  | "proposals"
  | "contracts"
  | "messages"
  | "profile"
  | "verification"
  | "background-check"
  | "portfolio"
  | "reviews"
  | "earnings"
  | "membership"
  | "shop"
  | "support"
  | "settings"
  | "jobs"
  | "bookings"
  | "payments"
  | "users"
  | "pilots"
  | "clients"
  | "applications"
  | "subscriptions"
  | "discount"
  | "disputes"
  | "squadron"
  | "achievements"
  | "certificates"
  | "wings"
  | "onboarding"
  | "waitlist"
  | "reports"
  | "cms"
  | "permissions"
  | "regions";

export type DashboardNavItem = {
  label: string;
  href: string;
  icon: DashboardNavIconId;
  /** Pathnames that should not activate this item via prefix match. */
  activeExclude?: readonly string[];
};

export type DashboardNavGroup = {
  label: string;
  items: readonly DashboardNavItem[];
  /** Hide section label — Figma admin uses a flat nav list. */
  hideLabel?: boolean;
};

export type DashboardShellUser = {
  displayName: string;
  subtitle: string;
  initials: string;
  avatarUrl?: string | null;
};

export type DashboardRankCardData = {
  callSign: string;
  rankLabel: string;
  progressPct: number;
  progressLabel?: string;
  ariaLabel?: string;
};

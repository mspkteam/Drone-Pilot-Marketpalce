import type { DashboardNavGroup } from "@/types/dashboard-nav";

/**
 * Admin / moderator sidebar — Figma section `808:24076` (flat nav list).
 * Permissions is super-admin only.
 */
export const adminNavGroups: readonly DashboardNavGroup[] = [
  {
    label: "Navigation",
    hideLabel: true,
    items: [
      { label: "Dashboard", href: "/dashboard/admin", icon: "dashboard" },
      { label: "Users", href: "/dashboard/admin/users", icon: "users" },
      {
        label: "Pilot Approvals",
        href: "/dashboard/admin/pilots",
        icon: "pilots",
      },
      {
        label: "Client Approvals",
        href: "/dashboard/admin/clients",
        icon: "clients",
      },
      {
        label: "Remote Aviator Verification",
        href: "/dashboard/admin/verifications",
        icon: "verification",
      },
      {
        label: "Background Checks",
        href: "/dashboard/admin/background-checks",
        icon: "background-check",
      },
      { label: "Job Approval", href: "/dashboard/admin/jobs", icon: "jobs" },
      {
        label: "Subscriptions",
        href: "/dashboard/admin/subscriptions",
        icon: "subscriptions",
      },
      {
        label: "Discount Codes",
        href: "/dashboard/admin/discount-codes",
        icon: "discount",
      },
      {
        label: "Commissions",
        href: "/dashboard/admin/payments",
        icon: "payments",
      },
      { label: "Disputes", href: "/dashboard/admin/disputes", icon: "disputes" },
      {
        label: "Reviews",
        href: "/dashboard/admin/reviews",
        icon: "reviews",
      },
      {
        label: "Squadron Voting",
        href: "/dashboard/admin/squadron-voting",
        icon: "squadron",
      },
      { label: "Messages", href: "/dashboard/admin/messages", icon: "messages" },
      { label: "Support Chat", href: "/dashboard/admin/support", icon: "support" },
      {
        label: "Certificates",
        href: "/dashboard/admin/certificates",
        icon: "certificates",
      },
      {
        label: "Badges & Wings",
        href: "/dashboard/admin/achievements",
        icon: "achievements",
      },
      { label: "Uniform Shop", href: "/dashboard/admin/shop", icon: "shop" },
      { label: "Regions", href: "/dashboard/admin/regions", icon: "regions" },
      { label: "Reports", href: "/dashboard/admin/reports", icon: "reports" },
      { label: "CMS Pages", href: "/dashboard/admin/cms", icon: "cms" },
      {
        label: "Permissions",
        href: "/dashboard/admin/permissions",
        icon: "permissions",
      },
      { label: "Settings", href: "/dashboard/admin/settings", icon: "settings" },
      {
        label: "Security",
        href: "/dashboard/admin/security",
        icon: "permissions",
      },
    ],
  },
] as const;

export const adminNav = adminNavGroups.flatMap((g) => g.items);

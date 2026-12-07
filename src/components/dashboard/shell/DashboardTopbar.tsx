"use client";

import { AppIcon } from "@/components/icons/AppIcon";
import { DashboardModeSwitcher } from "@/components/dashboard/shell/DashboardModeSwitcher";
import { NotificationBell } from "@/components/notifications/NotificationBell";
import { ArrowLeft, PanelLeftClose, PanelLeftOpen } from "lucide-react";
import { useRouter } from "next/navigation";

type DashboardTopbarProps = {
  navExpanded: boolean;
  navToggleLabel: string;
  onSidebarToggle: () => void;
};

export function DashboardTopbar({
  navExpanded,
  navToggleLabel,
  onSidebarToggle,
}: DashboardTopbarProps) {
  const router = useRouter();

  return (
    <header className="dashboard-topbar">
      <div className="flex min-w-0 items-center gap-2">
        <button
          type="button"
          className="dashboard-topbar-icon-btn"
          aria-expanded={navExpanded}
          aria-label={navToggleLabel}
          onClick={onSidebarToggle}
        >
          <AppIcon
            icon={navExpanded ? PanelLeftClose : PanelLeftOpen}
            className="h-5 w-5"
            strokeWidth={1.75}
          />
        </button>
        <button
          type="button"
          className="dashboard-topbar-back"
          onClick={() => router.back()}
        >
          <AppIcon icon={ArrowLeft} className="h-4 w-4" strokeWidth={1.75} />
          <span>Back</span>
        </button>
      </div>
      <div className="ml-auto flex items-center gap-3">
        <DashboardModeSwitcher />
        <NotificationBell indicator="dot" />
      </div>
    </header>
  );
}

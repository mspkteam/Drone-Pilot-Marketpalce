import Link from "next/link";
import { AppIcon } from "@/components/icons/AppIcon";
import { AdminOperationsActions } from "@/components/dashboard/admin/AdminOperationsActions";
import { AdminPlatformGrowthPanel } from "@/components/dashboard/admin/AdminPlatformGrowthPanel";
import { AdminSystemIntegrityPanel } from "@/components/dashboard/admin/AdminSystemIntegrityPanel";
import type {
  AdminActionQueueItem,
  AdminOperationsDashboardData,
} from "@/types/admin-operations";
import {
  AlertTriangle,
  Briefcase,
  ClipboardList,
  ShieldCheck,
  UserPlus,
  Users,
  Wallet,
  type LucideIcon,
} from "lucide-react";

type AdminOperationsDashboardProps = {
  data: AdminOperationsDashboardData;
};

const QUEUE_ICONS: Record<AdminActionQueueItem["icon"], LucideIcon> = {
  alert: AlertTriangle,
  "user-plus": UserPlus,
  wallet: Wallet,
  shield: ShieldCheck,
  briefcase: Briefcase,
  users: Users,
  clipboard: ClipboardList,
};

export function AdminOperationsDashboard({ data }: AdminOperationsDashboardProps) {
  return (
    <div className="admin-ops-page">
      <section className="admin-ops-hero" aria-label="Operations command center">
        <div className="admin-ops-hero-inner">
          <div className="admin-ops-hero-copy">
            <p className="admin-ops-eyebrow">Member Center</p>
            <h1 className="admin-ops-hero-title">Operations Dashboard</h1>
            <p className="admin-ops-hero-desc">
              Welcome back, officer. Here&apos;s how the platform is performing
              right now.
            </p>
          </div>
          <AdminOperationsActions exportRows={data.exportRows} />
        </div>
      </section>

      <section className="admin-ops-stats-grid" aria-label="Platform statistics">
        {data.stats.map((stat) => (
          <article key={stat.label} className="admin-ops-stat-card">
            <p className="admin-ops-stat-label">{stat.label}</p>
            <p className="admin-ops-stat-value">{stat.value}</p>
            <p
              className={`admin-ops-stat-sub${
                stat.subtextTone === "success" ? " admin-ops-stat-sub--success" : ""
              }`}
            >
              {stat.subtext}
            </p>
          </article>
        ))}
      </section>

      <div className="admin-ops-main-grid">
        <div className="admin-ops-main-left">
          <AdminPlatformGrowthPanel series={data.growth} />

          <AdminSystemIntegrityPanel data={data.systemIntegrity} />
        </div>

        <div className="admin-ops-main-right">
          <section className="admin-ops-panel">
            <div className="admin-ops-panel-head">
              <div>
                <h2 className="admin-ops-panel-title">Critical action queue</h2>
                <p className="admin-ops-panel-sub">Items waiting on you</p>
              </div>
            </div>
            {data.actionQueue.length > 0 ? (
              <ul className="admin-ops-queue-list">
                {data.actionQueue.map((item) => {
                  const Glyph = QUEUE_ICONS[item.icon] ?? AlertTriangle;
                  return (
                    <li key={item.id}>
                      <Link
                        href={item.href}
                        className={`admin-ops-queue-item admin-ops-queue-item--${item.tone}`}
                      >
                        <span className="admin-ops-queue-icon" aria-hidden>
                          <AppIcon icon={Glyph} className="h-4 w-4" strokeWidth={1.75} />
                        </span>
                        <span className="admin-ops-queue-body">
                          <span className="admin-ops-queue-type">{item.typeLabel}</span>
                          <span className="admin-ops-queue-text">{item.text}</span>
                        </span>
                        <span className="admin-ops-queue-action">{item.actionLabel}</span>
                      </Link>
                    </li>
                  );
                })}
              </ul>
            ) : (
              <p className="admin-ops-empty">No critical items in queue.</p>
            )}
          </section>

          <section className="admin-ops-panel">
            <div className="admin-ops-panel-head">
              <h2 className="admin-ops-panel-title">Recent sign-ups</h2>
            </div>
            {data.recentSignups.length > 0 ? (
              <ul className="admin-ops-signups-list">
                {data.recentSignups.map((signup) => (
                  <li key={signup.id} className="admin-ops-signup-row">
                    <span className="admin-ops-signup-avatar">{signup.initials}</span>
                    <span className="admin-ops-signup-copy">
                      <span className="admin-ops-signup-name">{signup.name}</span>
                      <span className="admin-ops-signup-time">{signup.timeAgo}</span>
                    </span>
                    <span className="admin-ops-signup-badge">{signup.badge}</span>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="admin-ops-empty">No recent sign-ups.</p>
            )}
          </section>
        </div>
      </div>
    </div>
  );
}

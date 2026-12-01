import Link from "next/link";
import { AppIcon, ArrowUpRight, BadgeCheck } from "@/components/icons";
import { PILOT_DASHBOARD_ROUTES } from "@/lib/pilot/dashboard-routes";
import type { PilotDashboardPageData } from "@/lib/pilot/dashboard-page-data";

type PilotDashboardHeroProps = {
  data: PilotDashboardPageData;
};

export function PilotDashboardHero({ data }: PilotDashboardHeroProps) {
  const jobCount = data.hero.newRecommendedJobs;
  const proposalCount = data.hero.proposalsAwaitingResponse;
  const jobLabel = jobCount === 1 ? "job" : "jobs";
  const proposalLabel = proposalCount === 1 ? "proposal" : "proposals";
  const isNewPilot =
    data.stats.completedJobs === 0 &&
    (data.profileStrength.pct < 50 ||
      /^new pilot$/i.test(data.displayName.trim()));
  const greeting = isNewPilot
    ? `Welcome, ${data.displayName}`
    : `Welcome back, ${data.displayName}`;

  return (
    <section className="pilot-dashboard-hero" aria-label="Pilot status">
      <div className="pilot-dashboard-hero-inner">
        <div className="pilot-dashboard-hero-copy">
          <p className="pilot-dashboard-eyebrow">Pilot status</p>
          <h1 className="pilot-dashboard-hero-title">{greeting}</h1>
          <p className="pilot-dashboard-hero-desc">
            You have{" "}
            <span className="pilot-dashboard-gold">
              {jobCount} new recommended {jobLabel}
            </span>{" "}
            and {proposalCount} {proposalLabel} awaiting client response.
          </p>

          <div className="pilot-dashboard-badges">
            <span className="pilot-dashboard-badge pilot-dashboard-badge--gold">
              {data.rankBadge}
            </span>
            {data.isVerified ? (
              <span className="pilot-dashboard-badge pilot-dashboard-badge--verified">
                <AppIcon
                  icon={BadgeCheck}
                  className="pilot-dashboard-badge-icon"
                  strokeWidth={1.75}
                />
                Verified
              </span>
            ) : (
              <span className="pilot-dashboard-badge">Unverified</span>
            )}
            {data.membershipDaysLeft != null ? (
              <span className="pilot-dashboard-badge">
                Membership · {data.membershipDaysLeft}d left
              </span>
            ) : null}
          </div>
        </div>

        <div className="pilot-dashboard-hero-actions">
          <Link href={PILOT_DASHBOARD_ROUTES.browseJobs} className="pilot-dashboard-btn-primary">
            Browse Jobs
            <AppIcon icon={ArrowUpRight} className="pilot-dashboard-btn-icon" strokeWidth={1.75} />
          </Link>
          <Link href={PILOT_DASHBOARD_ROUTES.profile} className="pilot-dashboard-btn-outline">
            Complete Profile
            <AppIcon icon={ArrowUpRight} className="pilot-dashboard-btn-icon" strokeWidth={1.75} />
          </Link>
        </div>
      </div>
    </section>
  );
}

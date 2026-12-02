"use client";

import Link from "next/link";
import { useCallback, useEffect, useMemo, useState } from "react";
import { isPublicPilotProfileEnabled } from "@/lib/public-access";
import { formatDisplayDateShort } from "@/lib/format/date";
import type { AdminPilotDto } from "@/types/admin";
import type { PilotProfileStatus } from "@/types/pilot";
import { cn } from "@/lib/utils";

type PilotFilter = PilotProfileStatus | "all";

const TABS: Array<{ value: PilotFilter; label: string }> = [
  { value: "pending_review", label: "Pending" },
  { value: "approved", label: "Approved" },
  { value: "rejected", label: "Rejected" },
  { value: "all", label: "All" },
];

function initials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return "?";
  if (parts.length === 1) return parts[0]!.slice(0, 2).toUpperCase();
  return `${parts[0]![0] ?? ""}${parts[1]![0] ?? ""}`.toUpperCase();
}

function statusLabel(status: PilotProfileStatus): string {
  switch (status) {
    case "pending_review":
      return "Pending review";
    case "approved":
      return "Approved";
    case "rejected":
      return "Rejected";
    default:
      return status;
  }
}

function panelTitle(filter: PilotFilter): string {
  switch (filter) {
    case "pending_review":
      return "Pending pilot reviews";
    case "approved":
      return "Approved pilots";
    case "rejected":
      return "Rejected pilots";
    default:
      return "All pilots";
  }
}

export function AdminPilotsPanel() {
  const [filter, setFilter] = useState<PilotFilter>("pending_review");
  const [search, setSearch] = useState("");
  const [pilots, setPilots] = useState<AdminPilotDto[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [actingId, setActingId] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch("/api/admin/pilots?status=all");
      const data = await res.json();
      if (!res.ok) {
        setError(data.error ?? "Failed to load pilots.");
        setPilots([]);
      } else {
        setPilots(data.pilots ?? []);
      }
    } catch {
      setError("Failed to load pilots.");
      setPilots([]);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  const counts = useMemo(() => {
    const pending = pilots.filter((p) => p.status === "pending_review").length;
    const approved = pilots.filter((p) => p.status === "approved").length;
    const rejected = pilots.filter((p) => p.status === "rejected").length;
    return { pending, approved, rejected, all: pilots.length };
  }, [pilots]);

  const visible = useMemo(() => {
    const q = search.trim().toLowerCase();
    return pilots.filter((p) => {
      if (filter !== "all" && p.status !== filter) return false;
      if (!q) return true;
      return [p.displayName, p.email, p.locationCity, p.locationRegion, p.licenseNumber]
        .filter(Boolean)
        .join(" ")
        .toLowerCase()
        .includes(q);
    });
  }, [pilots, filter, search]);

  async function moderate(id: string, action: "approve" | "reject") {
    setActingId(id);
    setError(null);
    try {
      const res = await fetch(`/api/admin/pilots/${id}/${action}`, {
        method: "POST",
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error ?? "Action failed.");
      } else {
        await load();
      }
    } catch {
      setError("Action failed.");
    } finally {
      setActingId(null);
    }
  }

  return (
    <div className="admin-approvals-page">
      <header className="admin-approvals-hero">
        <div>
          <p className="admin-approvals-eyebrow">Fleet moderation</p>
          <h1 className="admin-approvals-title">Pilot approvals</h1>
          <p className="admin-approvals-desc">
            Review onboarding submissions, approve marketplace access, or reject
            incomplete profiles. Full roster editing stays under Users.
          </p>
        </div>
        <Link
          href="/dashboard/admin/users?role=pilot"
          className="admin-approvals-hero-link"
        >
          Open pilot roster →
        </Link>
      </header>

      <section className="admin-approvals-stats" aria-label="Pilot queue stats">
        <button
          type="button"
          className={cn(
            "admin-approvals-stat admin-approvals-stat--pending",
            filter === "pending_review" && "admin-approvals-stat--active",
          )}
          onClick={() => setFilter("pending_review")}
        >
          <p className="admin-approvals-stat-label">Pending review</p>
          <p className="admin-approvals-stat-value">{counts.pending}</p>
          <p className="admin-approvals-stat-hint">Needs a decision</p>
        </button>
        <button
          type="button"
          className={cn(
            "admin-approvals-stat",
            filter === "approved" && "admin-approvals-stat--active",
          )}
          onClick={() => setFilter("approved")}
        >
          <p className="admin-approvals-stat-label">Approved</p>
          <p className="admin-approvals-stat-value">{counts.approved}</p>
          <p className="admin-approvals-stat-hint">Live on roster</p>
        </button>
        <button
          type="button"
          className={cn(
            "admin-approvals-stat",
            filter === "rejected" && "admin-approvals-stat--active",
          )}
          onClick={() => setFilter("rejected")}
        >
          <p className="admin-approvals-stat-label">Rejected</p>
          <p className="admin-approvals-stat-value">{counts.rejected}</p>
          <p className="admin-approvals-stat-hint">Returned for fixes</p>
        </button>
        <button
          type="button"
          className={cn(
            "admin-approvals-stat",
            filter === "all" && "admin-approvals-stat--active",
          )}
          onClick={() => setFilter("all")}
        >
          <p className="admin-approvals-stat-label">All pilots</p>
          <p className="admin-approvals-stat-value">{counts.all}</p>
          <p className="admin-approvals-stat-hint">Full queue</p>
        </button>
      </section>

      <section className="admin-approvals-panel" aria-label="Pilot approval queue">
        <div className="admin-approvals-toolbar">
          <div className="admin-approvals-toolbar-top">
            <div>
              <h2 className="admin-approvals-panel-title">{panelTitle(filter)}</h2>
              <p className="admin-approvals-panel-sub">
                {loading
                  ? "Loading queue…"
                  : `${visible.length} pilot${visible.length === 1 ? "" : "s"} shown`}
              </p>
            </div>
            <button
              type="button"
              className="admin-approvals-btn admin-approvals-btn--ghost"
              onClick={() => void load()}
            >
              Refresh
            </button>
          </div>

          <div className="admin-approvals-tabs" role="tablist" aria-label="Pilot status">
            {TABS.map((tab) => {
              const count =
                tab.value === "pending_review"
                  ? counts.pending
                  : tab.value === "approved"
                    ? counts.approved
                    : tab.value === "rejected"
                      ? counts.rejected
                      : counts.all;
              return (
                <button
                  key={tab.value}
                  type="button"
                  role="tab"
                  aria-selected={filter === tab.value}
                  className={cn(
                    "admin-approvals-tab",
                    filter === tab.value && "admin-approvals-tab--active",
                  )}
                  onClick={() => setFilter(tab.value)}
                >
                  {tab.label}
                  <span className="admin-approvals-tab-count">{count}</span>
                </button>
              );
            })}
          </div>

          <label className="sr-only" htmlFor="admin-pilot-approvals-search">
            Search pilots
          </label>
          <input
            id="admin-pilot-approvals-search"
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search by name, email, location, or license…"
            className="admin-approvals-search"
          />
        </div>

        {error ? (
          <p className="admin-approvals-alert" role="alert">
            {error}
          </p>
        ) : null}

        <div className="admin-approvals-body">
          {loading ? (
            <p className="admin-approvals-muted">Loading pilots…</p>
          ) : visible.length === 0 ? (
            <div className="admin-approvals-empty">
              <p className="admin-approvals-empty-title">No pilots in this view</p>
              <p className="admin-approvals-empty-copy">
                Try another status tab or clear the search.
              </p>
            </div>
          ) : (
            <ul className="admin-approvals-list">
              {visible.map((p) => (
                <li key={p.id} className="admin-approvals-row">
                  <div className="admin-approvals-identity">
                    <span className="admin-approvals-avatar" aria-hidden>
                      {initials(p.displayName)}
                    </span>
                    <div className="admin-approvals-identity-copy">
                      <p className="admin-approvals-name">{p.displayName}</p>
                      <p className="admin-approvals-email">{p.email}</p>
                      <div className="admin-approvals-meta">
                        <span className="admin-approvals-meta-item">
                          <strong>Location</strong>{" "}
                          {[p.locationCity, p.locationRegion].filter(Boolean).join(", ") ||
                            "Not set"}
                        </span>
                        <span className="admin-approvals-meta-item">
                          <strong>License</strong> {p.licenseNumber || "Pending docs"}
                        </span>
                        <span className="admin-approvals-meta-item">
                          <strong>Joined</strong> {formatDisplayDateShort(p.createdAt)}
                        </span>
                        {p.membershipTierName ? (
                          <span className="admin-approvals-meta-item">
                            <strong>Tier</strong> {p.membershipTierName}
                            {p.jobVisibilityDelayHours != null
                              ? ` · ${p.jobVisibilityDelayHours === 0 ? "immediate" : `${p.jobVisibilityDelayHours}h`} visibility`
                              : ""}
                            {p.canApply === false ? " · view only" : ""}
                          </span>
                        ) : (
                          <span className="admin-approvals-meta-item">
                            <strong>Tier</strong> No active membership
                          </span>
                        )}
                      </div>
                    </div>
                  </div>

                  <div className="admin-approvals-side">
                    <span
                      className={cn(
                        "admin-approvals-badge",
                        `admin-approvals-badge--${p.status}`,
                      )}
                    >
                      {statusLabel(p.status)}
                    </span>
                    <div className="admin-approvals-actions">
                      {p.status === "approved" && isPublicPilotProfileEnabled() ? (
                        <Link href={`/pilots/${p.id}`} className="admin-approvals-link">
                          Public profile
                        </Link>
                      ) : null}
                      <Link
                        href={`/dashboard/admin/users/${p.userId}?from=pilots`}
                        className="admin-approvals-link"
                      >
                        View profile
                      </Link>
                      {p.status === "pending_review" ? (
                        <>
                          <button
                            type="button"
                            className="admin-approvals-btn admin-approvals-btn--primary"
                            disabled={actingId === p.id}
                            onClick={() => void moderate(p.id, "approve")}
                          >
                            Approve
                          </button>
                          <button
                            type="button"
                            className="admin-approvals-btn admin-approvals-btn--ghost"
                            disabled={actingId === p.id}
                            onClick={() => void moderate(p.id, "reject")}
                          >
                            Reject
                          </button>
                        </>
                      ) : null}
                    </div>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </div>
      </section>
    </div>
  );
}

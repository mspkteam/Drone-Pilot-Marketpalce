"use client";

import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import { PilotStatusBadge } from "@/components/pilot/PilotStatusBadge";
import { Button } from "@/components/ui/Button";
import { approvalStatusFilterTabs } from "@/lib/ui/status-filter-tabs";
import { isPublicPilotProfileEnabled } from "@/lib/public-access";
import type { AdminPilotDto } from "@/types/admin";
import type { PilotProfileStatus } from "@/types/pilot";
import { cn } from "@/lib/utils";

const FILTERS = approvalStatusFilterTabs({
  pending: "pending_review",
  approved: "approved",
  rejected: "rejected",
});

export function AdminPilotsPanel() {
  const [filter, setFilter] = useState<PilotProfileStatus | "all">(
    "pending_review",
  );
  const [pilots, setPilots] = useState<AdminPilotDto[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [actingId, setActingId] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch(`/api/admin/pilots?status=${filter}`);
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
  }, [filter]);

  useEffect(() => {
    void load();
  }, [load]);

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
    <div>
      <div className="admin-queue-filters-wrap">
        <div className="admin-queue-filters" role="tablist" aria-label="Pilot status">
          {FILTERS.map((f) => (
            <button
              key={f.value}
              type="button"
              role="tab"
              aria-selected={filter === f.value}
              onClick={() => setFilter(f.value)}
              className={cn(
                "admin-queue-filter",
                filter === f.value && "admin-queue-filter--active",
              )}
            >
              {f.label}
            </button>
          ))}
          <button
            type="button"
            className="admin-queue-refresh"
            onClick={() => void load()}
          >
            Refresh
          </button>
        </div>
        <div className="admin-queue-filters-divider" aria-hidden />
      </div>

      {error ? (
        <p className="ras-alert ras-alert--danger" role="alert">
          {error}
        </p>
      ) : null}

      {loading ? (
        <p className="admin-queue-muted">Loading pilots…</p>
      ) : pilots.length === 0 ? (
        <div className="admin-queue-empty">
          <p className="admin-queue-empty-title">No pilots in this queue</p>
          <p className="admin-queue-muted">Try another status filter.</p>
        </div>
      ) : (
        <ul className="admin-queue-list">
          {pilots.map((p) => (
            <li key={p.id} className="admin-queue-card">
              <div>
                <p className="admin-queue-card-title">{p.displayName}</p>
                <p className="admin-queue-card-meta">{p.email}</p>
                <p className="admin-queue-card-sub">
                  {p.locationCity ?? "—"}
                  {p.locationRegion ? `, ${p.locationRegion}` : ""} · License{" "}
                  {p.licenseNumber}
                  {p.isPublic ? " · Public" : ""}
                </p>
                {p.membershipTierName ? (
                  <p className="admin-queue-card-sub">
                    {p.membershipTierName} ({p.membershipTierCode}) ·{" "}
                    {p.membershipStatus} · visibility{" "}
                    {p.jobVisibilityDelayHours === 0
                      ? "immediate"
                      : `${p.jobVisibilityDelayHours}h`}{" "}
                    · {p.canApply ? "can bid" : "view only"}
                    {p.instructorEligible ? " · instructor" : ""}
                  </p>
                ) : (
                  <p className="admin-queue-card-sub">No active membership tier</p>
                )}
              </div>
              <div className="admin-queue-card-actions">
                <PilotStatusBadge status={p.status} />
                {p.status === "approved" && isPublicPilotProfileEnabled() ? (
                  <Link href={`/pilots/${p.id}`} className="admin-queue-link">
                    Public profile
                  </Link>
                ) : null}
                <Link
                  href={`/dashboard/admin/users/${p.userId}?from=pilots`}
                  className="admin-queue-link"
                >
                  View profile
                </Link>
                {p.status === "pending_review" ? (
                  <div className="flex flex-wrap gap-2">
                    <Button
                      type="button"
                      size="sm"
                      disabled={actingId === p.id}
                      onClick={() => void moderate(p.id, "approve")}
                    >
                      Approve
                    </Button>
                    <Button
                      type="button"
                      size="sm"
                      variant="ghost"
                      disabled={actingId === p.id}
                      onClick={() => void moderate(p.id, "reject")}
                    >
                      Reject
                    </Button>
                  </div>
                ) : null}
              </div>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

"use client";

import { useCallback, useEffect, useState } from "react";
import { ApplicationStatusBadge } from "@/components/applications/ApplicationStatusBadge";
import { Button } from "@/components/ui/Button";
import { formatDisplayDateShort } from "@/lib/format/date";
import type { AdminApplicationDto } from "@/types/admin";
import type { ApplicationStatus } from "@/types/application";

export function AdminApplicationsPanel() {
  const [applications, setApplications] = useState<AdminApplicationDto[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch("/api/admin/applications");
      const data = await res.json();
      if (!res.ok) {
        setError(data.error ?? "Failed to load applications.");
        setApplications([]);
      } else {
        setApplications(data.applications ?? []);
      }
    } catch {
      setError("Failed to load applications.");
      setApplications([]);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  return (
    <div className="admin-queue-page">
      <div className="admin-queue-filters">
        <Button type="button" variant="ghost" size="sm" onClick={() => void load()}>
          Refresh
        </Button>
      </div>

      {error ? (
        <p className="ras-alert ras-alert--danger" role="alert">
          {error}
        </p>
      ) : null}

      {loading ? (
        <p className="admin-queue-muted">Loading applications…</p>
      ) : applications.length === 0 ? (
        <div className="admin-queue-empty">
          <p className="admin-queue-empty-title">No applications yet</p>
          <p className="admin-queue-muted">
            Pilot bids will appear here as jobs receive proposals.
          </p>
        </div>
      ) : (
        <ul className="admin-queue-list">
          {applications.map((a) => (
            <li key={a.id} className="admin-queue-card">
              <div>
                <p className="admin-queue-card-title">{a.jobTitle}</p>
                <p className="admin-queue-card-meta">
                  {a.pilotName} · {a.currency} {a.proposedAmount.toLocaleString()}
                </p>
                <p className="admin-queue-card-sub">
                  Submitted {formatDisplayDateShort(a.submittedAt)}
                </p>
              </div>
              <div className="admin-queue-card-actions">
                <ApplicationStatusBadge status={a.status as ApplicationStatus} />
              </div>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

"use client";

import { useCallback, useEffect, useState } from "react";
import { Button } from "@/components/ui/Button";
import { formatDisplayDateShort } from "@/lib/format/date";
import { getWaitlistRoleLabel } from "@/lib/waitlist/status";
import type { WaitlistEntryDto, WaitlistRoleInterest } from "@/types/waitlist";
import { cn } from "@/lib/utils";

const FILTERS: { value: WaitlistRoleInterest | "all"; label: string }[] = [
  { value: "all", label: "All" },
  { value: "pilot", label: "Pilots" },
  { value: "client", label: "Clients" },
  { value: "both", label: "Both" },
];

export function AdminWaitlistPanel() {
  const [filter, setFilter] = useState<WaitlistRoleInterest | "all">("all");
  const [entries, setEntries] = useState<WaitlistEntryDto[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch(`/api/admin/waitlist?role=${filter}`);
      const data = await res.json();
      if (!res.ok) {
        setError(data.error ?? "Failed to load waitlist.");
        setEntries([]);
      } else {
        setEntries(data.entries ?? []);
      }
    } catch {
      setError("Failed to load waitlist.");
      setEntries([]);
    } finally {
      setLoading(false);
    }
  }, [filter]);

  useEffect(() => {
    void load();
  }, [load]);

  return (
    <div className="admin-queue-page">
      <div className="admin-queue-filters">
        {FILTERS.map((f) => (
          <button
            key={f.value}
            type="button"
            onClick={() => setFilter(f.value)}
            className={cn("filter-pill", filter === f.value && "filter-pill-active")}
          >
            {f.label}
          </button>
        ))}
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
        <p className="admin-queue-muted">Loading waitlist…</p>
      ) : entries.length === 0 ? (
        <div className="admin-queue-empty">
          <p className="admin-queue-empty-title">No waitlist signups yet</p>
          <p className="admin-queue-muted">New interest will show here by role.</p>
        </div>
      ) : (
        <div className="admin-queue-table-wrap">
          <table className="admin-queue-table">
            <thead>
              <tr>
                <th>Email</th>
                <th>Name</th>
                <th>Interest</th>
                <th>Region</th>
                <th>Source</th>
                <th>Joined</th>
              </tr>
            </thead>
            <tbody>
              {entries.map((e) => (
                <tr key={e.id}>
                  <td>{e.email}</td>
                  <td className="muted">{e.name ?? "—"}</td>
                  <td>{getWaitlistRoleLabel(e.roleInterest)}</td>
                  <td className="muted">{e.region ?? "—"}</td>
                  <td className="muted">{e.source ?? "—"}</td>
                  <td className="muted">{formatDisplayDateShort(e.createdAt)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}

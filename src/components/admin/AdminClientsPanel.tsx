"use client";

import Link from "next/link";
import { useCallback, useEffect, useMemo, useState } from "react";
import { Button } from "@/components/ui/Button";
import type { AdminClientDto } from "@/types/admin";
import { cn } from "@/lib/utils";

type ClientFilter = "needs_approval" | "all" | "active" | "suspended";

const FILTERS: Array<{ value: ClientFilter; label: string }> = [
  { value: "needs_approval", label: "Needs approval" },
  { value: "all", label: "All" },
  { value: "active", label: "Active" },
  { value: "suspended", label: "Suspended" },
];

function needsApproval(status: string): boolean {
  return status === "draft" || status === "pending_review";
}

export function AdminClientsPanel() {
  const [clients, setClients] = useState<AdminClientDto[]>([]);
  const [filter, setFilter] = useState<ClientFilter>("needs_approval");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [actingId, setActingId] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch("/api/admin/clients");
      const data = await res.json();
      if (!res.ok) {
        setError(data.error ?? "Failed to load clients.");
        setClients([]);
      } else {
        setClients(data.clients ?? []);
      }
    } catch {
      setError("Failed to load clients.");
      setClients([]);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  const visible = useMemo(() => {
    if (filter === "all") return clients;
    if (filter === "needs_approval") {
      return clients.filter((c) => needsApproval(c.status));
    }
    return clients.filter((c) => c.status === filter);
  }, [clients, filter]);

  async function approveClient(client: AdminClientDto) {
    setActingId(client.id);
    setError(null);
    try {
      const res = await fetch(`/api/admin/users/${client.userId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          client: { status: "active" },
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error ?? "Approve failed.");
        return;
      }
      await load();
    } catch {
      setError("Approve failed.");
    } finally {
      setActingId(null);
    }
  }

  return (
    <div>
      <div className="admin-queue-filters-wrap">
        <div className="admin-queue-filters" role="tablist" aria-label="Client status">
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
        <p className="admin-queue-muted">Loading clients…</p>
      ) : visible.length === 0 ? (
        <div className="admin-queue-empty">
          <p className="admin-queue-empty-title">No clients in this queue</p>
          <p className="admin-queue-muted">Try another filter.</p>
        </div>
      ) : (
        <ul className="admin-queue-list">
          {visible.map((c) => (
            <li key={c.id} className="admin-queue-card">
              <div>
                <p className="admin-queue-card-title">{c.contactName}</p>
                <p className="admin-queue-card-meta">
                  {c.email}
                  {c.companyName ? ` · ${c.companyName}` : ""}
                </p>
                <p className="admin-queue-card-sub">
                  {c.jobCount} job{c.jobCount === 1 ? "" : "s"} · Status {c.status}
                </p>
              </div>
              <div className="admin-queue-card-actions">
                <Link
                  href={`/dashboard/admin/users/${c.userId}?from=clients`}
                  className="admin-queue-link"
                >
                  View profile
                </Link>
                {needsApproval(c.status) ? (
                  <Button
                    type="button"
                    size="sm"
                    disabled={actingId === c.id}
                    onClick={() => void approveClient(c)}
                  >
                    {actingId === c.id ? "Approving…" : "Approve profile"}
                  </Button>
                ) : null}
              </div>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

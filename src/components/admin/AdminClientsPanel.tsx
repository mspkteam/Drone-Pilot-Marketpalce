"use client";

import Link from "next/link";
import { useCallback, useEffect, useMemo, useState } from "react";
import { formatDisplayDateShort } from "@/lib/format/date";
import type { AdminClientDto } from "@/types/admin";
import { cn } from "@/lib/utils";

type ClientFilter = "needs_approval" | "all" | "active" | "suspended";

const TABS: Array<{ value: ClientFilter; label: string }> = [
  { value: "needs_approval", label: "Needs approval" },
  { value: "active", label: "Active" },
  { value: "suspended", label: "Suspended" },
  { value: "all", label: "All" },
];

function needsApproval(status: string): boolean {
  return status === "draft" || status === "pending_review";
}

function initials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return "?";
  if (parts.length === 1) return parts[0]!.slice(0, 2).toUpperCase();
  return `${parts[0]![0] ?? ""}${parts[1]![0] ?? ""}`.toUpperCase();
}

function statusLabel(status: string): string {
  switch (status) {
    case "draft":
      return "Draft";
    case "pending_review":
      return "Pending review";
    case "active":
      return "Active";
    case "suspended":
      return "Suspended";
    default:
      return status;
  }
}

function panelTitle(filter: ClientFilter): string {
  switch (filter) {
    case "needs_approval":
      return "Clients needing approval";
    case "active":
      return "Active clients";
    case "suspended":
      return "Suspended clients";
    default:
      return "All clients";
  }
}

export function AdminClientsPanel() {
  const [clients, setClients] = useState<AdminClientDto[]>([]);
  const [filter, setFilter] = useState<ClientFilter>("needs_approval");
  const [search, setSearch] = useState("");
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

  const counts = useMemo(() => {
    const needs = clients.filter((c) => needsApproval(c.status)).length;
    const active = clients.filter((c) => c.status === "active").length;
    const suspended = clients.filter((c) => c.status === "suspended").length;
    return { needs, active, suspended, all: clients.length };
  }, [clients]);

  const visible = useMemo(() => {
    const q = search.trim().toLowerCase();
    return clients.filter((c) => {
      if (filter === "needs_approval" && !needsApproval(c.status)) return false;
      if (filter === "active" && c.status !== "active") return false;
      if (filter === "suspended" && c.status !== "suspended") return false;
      if (!q) return true;
      return [c.contactName, c.email, c.companyName]
        .filter(Boolean)
        .join(" ")
        .toLowerCase()
        .includes(q);
    });
  }, [clients, filter, search]);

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
    <div className="admin-approvals-page">
      <header className="admin-approvals-hero">
        <div>
          <p className="admin-approvals-eyebrow">Fleet moderation</p>
          <h1 className="admin-approvals-title">Client approvals</h1>
          <p className="admin-approvals-desc">
            Activate client profiles that are still draft or pending review.
            Job posts are approved separately in Job Approval.
          </p>
        </div>
        <Link
          href="/dashboard/admin/users?role=client"
          className="admin-approvals-hero-link"
        >
          Open client roster →
        </Link>
      </header>

      <section className="admin-approvals-stats" aria-label="Client queue stats">
        <button
          type="button"
          className={cn(
            "admin-approvals-stat admin-approvals-stat--needs",
            filter === "needs_approval" && "admin-approvals-stat--active",
          )}
          onClick={() => setFilter("needs_approval")}
        >
          <p className="admin-approvals-stat-label">Needs approval</p>
          <p className="admin-approvals-stat-value">{counts.needs}</p>
          <p className="admin-approvals-stat-hint">Draft or pending</p>
        </button>
        <button
          type="button"
          className={cn(
            "admin-approvals-stat",
            filter === "active" && "admin-approvals-stat--active",
          )}
          onClick={() => setFilter("active")}
        >
          <p className="admin-approvals-stat-label">Active</p>
          <p className="admin-approvals-stat-value">{counts.active}</p>
          <p className="admin-approvals-stat-hint">Can post projects</p>
        </button>
        <button
          type="button"
          className={cn(
            "admin-approvals-stat",
            filter === "suspended" && "admin-approvals-stat--active",
          )}
          onClick={() => setFilter("suspended")}
        >
          <p className="admin-approvals-stat-label">Suspended</p>
          <p className="admin-approvals-stat-value">{counts.suspended}</p>
          <p className="admin-approvals-stat-hint">Access paused</p>
        </button>
        <button
          type="button"
          className={cn(
            "admin-approvals-stat",
            filter === "all" && "admin-approvals-stat--active",
          )}
          onClick={() => setFilter("all")}
        >
          <p className="admin-approvals-stat-label">All clients</p>
          <p className="admin-approvals-stat-value">{counts.all}</p>
          <p className="admin-approvals-stat-hint">Full queue</p>
        </button>
      </section>

      <section className="admin-approvals-panel" aria-label="Client approval queue">
        <div className="admin-approvals-toolbar">
          <div className="admin-approvals-toolbar-top">
            <div>
              <h2 className="admin-approvals-panel-title">{panelTitle(filter)}</h2>
              <p className="admin-approvals-panel-sub">
                {loading
                  ? "Loading queue…"
                  : `${visible.length} client${visible.length === 1 ? "" : "s"} shown`}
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

          <div className="admin-approvals-tabs" role="tablist" aria-label="Client status">
            {TABS.map((tab) => {
              const count =
                tab.value === "needs_approval"
                  ? counts.needs
                  : tab.value === "active"
                    ? counts.active
                    : tab.value === "suspended"
                      ? counts.suspended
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

          <label className="sr-only" htmlFor="admin-client-approvals-search">
            Search clients
          </label>
          <input
            id="admin-client-approvals-search"
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search by name, email, or company…"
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
            <p className="admin-approvals-muted">Loading clients…</p>
          ) : visible.length === 0 ? (
            <div className="admin-approvals-empty">
              <p className="admin-approvals-empty-title">No clients in this view</p>
              <p className="admin-approvals-empty-copy">
                Try another status tab or clear the search.
              </p>
            </div>
          ) : (
            <ul className="admin-approvals-list">
              {visible.map((c) => (
                <li key={c.id} className="admin-approvals-row">
                  <div className="admin-approvals-identity">
                    <span className="admin-approvals-avatar" aria-hidden>
                      {initials(c.contactName)}
                    </span>
                    <div className="admin-approvals-identity-copy">
                      <p className="admin-approvals-name">{c.contactName}</p>
                      <p className="admin-approvals-email">{c.email}</p>
                      <div className="admin-approvals-meta">
                        <span className="admin-approvals-meta-item">
                          <strong>Company</strong> {c.companyName || "Not set"}
                        </span>
                        <span className="admin-approvals-meta-item">
                          <strong>Jobs</strong> {c.jobCount}
                        </span>
                        <span className="admin-approvals-meta-item">
                          <strong>Joined</strong> {formatDisplayDateShort(c.createdAt)}
                        </span>
                        {c.onboardingCompletedAt ? (
                          <span className="admin-approvals-meta-item">
                            <strong>Onboarding</strong> Complete
                          </span>
                        ) : (
                          <span className="admin-approvals-meta-item">
                            <strong>Onboarding</strong> Incomplete
                          </span>
                        )}
                      </div>
                    </div>
                  </div>

                  <div className="admin-approvals-side">
                    <span
                      className={cn(
                        "admin-approvals-badge",
                        `admin-approvals-badge--${c.status}`,
                      )}
                    >
                      {statusLabel(c.status)}
                    </span>
                    <div className="admin-approvals-actions">
                      <Link
                        href={`/dashboard/admin/users/${c.userId}?from=clients`}
                        className="admin-approvals-link"
                      >
                        View profile
                      </Link>
                      {needsApproval(c.status) ? (
                        <button
                          type="button"
                          className="admin-approvals-btn admin-approvals-btn--primary"
                          disabled={actingId === c.id}
                          onClick={() => void approveClient(c)}
                        >
                          {actingId === c.id ? "Approving…" : "Approve profile"}
                        </button>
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

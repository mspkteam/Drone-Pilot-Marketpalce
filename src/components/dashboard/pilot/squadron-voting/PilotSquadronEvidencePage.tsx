"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import type { PilotSquadronEvidence } from "@/lib/pilot/squadron-voting";

export function PilotSquadronEvidencePage({ ballotId }: { ballotId: string }) {
  const [evidence, setEvidence] = useState<PilotSquadronEvidence | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    setError(null);
    fetch(`/api/pilot/squadron-voting?evidence=${encodeURIComponent(ballotId)}`)
      .then(async (res) => {
        const json = (await res.json()) as {
          evidence?: PilotSquadronEvidence;
          error?: string;
        };
        if (cancelled) return;
        if (!res.ok) {
          setError(json.error ?? "Failed to load evidence.");
          return;
        }
        setEvidence(json.evidence ?? null);
      })
      .catch(() => {
        if (!cancelled) setError("Failed to load evidence.");
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [ballotId]);

  return (
    <div className="admin-squadron-page">
      <section className="admin-squadron-hero admin-ops-bracket-card">
        <div className="admin-ops-hero-glow" aria-hidden />
        <div className="admin-squadron-hero-copy">
          <p className="admin-ops-eyebrow">Peer Moderation</p>
          <h1 className="admin-squadron-hero-title">Case evidence</h1>
          <p className="admin-squadron-hero-desc">
            Review the dispute record before casting your squadron vote.
          </p>
          <p style={{ marginTop: "1rem" }}>
            <Link
              href="/dashboard/pilot/squadron-voting"
              className="admin-squadron-action"
            >
              ← Back to Squadron Voting
            </Link>
          </p>
        </div>
      </section>

      {error ? (
        <p className="admin-squadron-banner admin-squadron-banner--error" role="alert">
          {error}
        </p>
      ) : null}

      {loading ? (
        <p className="admin-squadron-empty">Loading evidence…</p>
      ) : evidence ? (
        <section className="pilot-squadron-evidence pilot-squadron-evidence--page">
          <h2 className="pilot-squadron-evidence-title">{evidence.missionTitle}</h2>
          <p className="pilot-squadron-evidence-meta">
            {evidence.clientName} vs {evidence.pilotName}
          </p>
          <div className="pilot-squadron-evidence-reason-block">
            <p className="pilot-squadron-evidence-label">Dispute reason</p>
            <p className="pilot-squadron-evidence-reason">{evidence.reason}</p>
          </div>

          <h3 className="pilot-squadron-evidence-subtitle">Timeline</h3>
          {evidence.entries.length === 0 ? (
            <p className="admin-squadron-empty">
              No evidence comments posted yet. Use the dispute reason above.
            </p>
          ) : (
            <ul className="pilot-squadron-evidence-list">
              {evidence.entries.map((entry) => (
                <li key={entry.id} className="pilot-squadron-evidence-item">
                  <p className="pilot-squadron-evidence-author">
                    {entry.authorLabel} ·{" "}
                    {new Date(entry.createdAt).toLocaleString()}
                  </p>
                  <p className="pilot-squadron-evidence-body">{entry.body}</p>
                </li>
              ))}
            </ul>
          )}

          <div className="pilot-squadron-evidence-footer">
            <Link
              href="/dashboard/pilot/squadron-voting"
              className="admin-squadron-action admin-squadron-action--gold"
            >
              Return to vote
            </Link>
          </div>
        </section>
      ) : (
        <p className="admin-squadron-empty">No evidence found for this ballot.</p>
      )}
    </div>
  );
}

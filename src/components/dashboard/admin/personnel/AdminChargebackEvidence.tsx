import type { AdminMemberDetailDto } from "@/lib/admin/member-detail";

const EVENT_LABELS: Record<string, string> = {
  terms_accepted: "Terms accepted",
  login: "Login",
  membership_purchased: "Membership purchased",
  membership_activated: "Membership activated",
  membership_upgraded: "Membership upgraded",
  membership_cancelled: "Membership cancelled",
  membership_renewed: "Membership renewed",
  membership_activity: "Membership activity",
  certificate_issued: "Certificate issued",
  document_distributed: "Document distributed",
};

function formatWhen(iso: string): string {
  return new Date(iso).toLocaleString("en-US", {
    year: "numeric",
    month: "short",
    day: "numeric",
    hour: "numeric",
    minute: "2-digit",
  });
}

export function AdminChargebackEvidence({
  member,
}: {
  member: AdminMemberDetailDto;
}) {
  const { termsAcceptance, chargebackEvidence } = member;

  return (
    <section
      className="admin-member-section admin-ops-bracket-card"
      aria-labelledby="chargeback-evidence-heading"
    >
      <h2 id="chargeback-evidence-heading" className="admin-member-section-title">
        Chargeback evidence
      </h2>
      <p className="admin-member-empty">
        Permanent records of Terms acceptance, membership, certificates, and
        account activity for payment disputes.
      </p>
      <dl className="mt-4 grid gap-2 text-sm">
        <div>
          <dt className="ras-muted">Terms accepted</dt>
          <dd>
            {termsAcceptance.acceptedAt
              ? `${formatWhen(termsAcceptance.acceptedAt)} · version ${termsAcceptance.version ?? "—"}`
              : "Not recorded"}
          </dd>
        </div>
        <div>
          <dt className="ras-muted">Acceptance IP</dt>
          <dd>{termsAcceptance.ipAddress ?? "—"}</dd>
        </div>
      </dl>
      {chargebackEvidence.length === 0 ? (
        <p className="admin-member-empty mt-4">No evidence events yet.</p>
      ) : (
        <ul className="mt-4 space-y-2 text-sm">
          {chargebackEvidence.map((row) => (
            <li key={row.id}>
              <span>{formatWhen(row.occurredAt)}</span>
              {" · "}
              <span>{EVENT_LABELS[row.eventType] ?? row.eventType}</span>
              {row.termsVersion ? ` · version ${row.termsVersion}` : ""}
              {row.ipAddress ? ` · ${row.ipAddress}` : ""}
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}

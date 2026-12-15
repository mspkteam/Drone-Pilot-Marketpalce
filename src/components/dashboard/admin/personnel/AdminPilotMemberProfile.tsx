"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useMemo, useState } from "react";
import type { WingDefinitionDto } from "@/types/wing";
import { PilotStatusBadge } from "@/components/pilot/PilotStatusBadge";
import { CountrySelect } from "@/components/ui/CountrySelect";
import { RegionSelect } from "@/components/ui/RegionSelect";
import { isPublicPilotProfileEnabled } from "@/lib/public-access";
import type { AdminMemberDetailDto } from "@/lib/admin/member-detail";
import { HONORARY_GRADE_OPTIONS } from "@/lib/admin/pilot-grades";
import {
  PROVIDER_ORG_ROLE_DEFINITIONS,
  type ProviderOrgRole,
} from "@/lib/admin/provider-org-roles";
import { SERVICE_RADIUS_KM_OPTIONS } from "@/lib/geo/regions";
import { LIVE_MEMBERSHIP_TIER_DEFINITIONS } from "@/lib/membership/tiers";
import { TIER_CODE_TO_PRICING_PLAN_CODE } from "@/lib/membership/pricing-tier-codes";
import { PILOT_PROFILE_STATUSES, type PilotProfileStatus } from "@/types/pilot";

const PILOT_STATUS_LABELS: Record<PilotProfileStatus, string> = {
  draft: "Draft",
  pending_review: "Pending review",
  approved: "Approved",
  rejected: "Rejected",
  suspended: "Suspended",
};

type PilotDetail = NonNullable<AdminMemberDetailDto["pilotDetail"]>;

type AdminPilotMemberProfileProps = {
  userId: string;
  pilot: PilotDetail;
  canEdit: boolean;
  canAssignBadges?: boolean;
  isSuperAdmin?: boolean;
  /** Platform officer (Moderator/Admin appointment) — org roles only, no pilot marketplace. */
  elevatedStaff?: boolean;
};

function formatDate(iso: string | null | undefined): string {
  if (!iso) return "—";
  return new Date(iso).toLocaleDateString("en-US", {
    year: "numeric",
    month: "short",
    day: "numeric",
  });
}

function Field({ label, value }: { label: string; value: React.ReactNode }) {
  return (
    <div className="admin-member-field">
      <dt>{label}</dt>
      <dd>{value || "—"}</dd>
    </div>
  );
}

function parseOptionalNumber(value: string): number | null {
  const trimmed = value.trim();
  if (!trimmed) return null;
  const num = Number(trimmed);
  return Number.isFinite(num) ? num : null;
}

export function AdminPilotMemberProfile({
  userId,
  pilot,
  canEdit,
  canAssignBadges = false,
  isSuperAdmin = false,
  elevatedStaff = false,
}: AdminPilotMemberProfileProps) {
  const router = useRouter();
  const [editing, setEditing] = useState(false);
  const [saving, setSaving] = useState(false);
  const [moderating, setModerating] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);
  const [orgRole, setOrgRole] = useState<ProviderOrgRole | "">(
    "squadron_commander",
  );
  const [orgUnitLabel, setOrgUnitLabel] = useState("");
  const [orgGroupId, setOrgGroupId] = useState("");
  const [orgSquadronId, setOrgSquadronId] = useState("");
  const [orgFlightId, setOrgFlightId] = useState("");
  const [orgNote, setOrgNote] = useState("");
  const [orgBusy, setOrgBusy] = useState(false);
  const [orgTree, setOrgTree] = useState<
    Array<{
      id: string;
      name: string;
      squadrons: Array<{
        id: string;
        name: string;
        flights: Array<{ id: string; name: string }>;
      }>;
    }>
  >([]);

  useEffect(() => {
    let cancelled = false;
    void (async () => {
      try {
        const res = await fetch("/api/admin/org-tree");
        if (!res.ok) return;
        const data = (await res.json()) as {
          groups?: typeof orgTree;
        };
        if (!cancelled) setOrgTree(data.groups ?? []);
      } catch {
        /* ignore */
      }
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  const orgSquadrons = useMemo(() => {
    return orgTree.find((g) => g.id === orgGroupId)?.squadrons ?? [];
  }, [orgTree, orgGroupId]);
  const orgFlights = useMemo(() => {
    return orgSquadrons.find((s) => s.id === orgSquadronId)?.flights ?? [];
  }, [orgSquadrons, orgSquadronId]);
  const selectedOrgRoleDef = useMemo(
    () =>
      orgRole
        ? PROVIDER_ORG_ROLE_DEFINITIONS.find((entry) => entry.role === orgRole)
        : null,
    [orgRole],
  );
  const selectedOrgAccessLabel =
    selectedOrgRoleDef?.accessLevel === "admin"
      ? "Admin dashboard"
      : selectedOrgRoleDef?.accessLevel === "moderator"
        ? "Moderator dashboard"
        : "Pilot only (no staff elevation)";

  const [displayName, setDisplayName] = useState(pilot.displayName);
  const [licenseNumber, setLicenseNumber] = useState(pilot.licenseNumber);
  const [licenseCountry, setLicenseCountry] = useState(
    pilot.licenseCountry ?? "",
  );
  const [bio, setBio] = useState(pilot.bio ?? "");
  const [locationCity, setLocationCity] = useState(pilot.locationCity ?? "");
  const [locationRegion, setLocationRegion] = useState(
    pilot.locationRegion ?? "",
  );
  const [locationCountry, setLocationCountry] = useState(
    pilot.locationCountry ?? "",
  );
  const [serviceRadiusKm, setServiceRadiusKm] = useState(
    pilot.serviceRadiusKm != null ? String(pilot.serviceRadiusKm) : "",
  );
  const [hourlyRateMin, setHourlyRateMin] = useState(
    pilot.hourlyRateMin != null ? String(pilot.hourlyRateMin) : "",
  );
  const [hourlyRateMax, setHourlyRateMax] = useState(
    pilot.hourlyRateMax != null ? String(pilot.hourlyRateMax) : "",
  );
  const [status, setStatus] = useState(pilot.status);
  const [isPublic, setIsPublic] = useState(pilot.isPublic);
  const [isFoundingPilot, setIsFoundingPilot] = useState(
    pilot.isFoundingPilot,
  );

  const [wingDefinitions, setWingDefinitions] = useState<WingDefinitionDto[]>(
    [],
  );
  const [loadingWings, setLoadingWings] = useState(false);
  const [assignWingId, setAssignWingId] = useState("");
  const [assignNote, setAssignNote] = useState("");
  const [assigningWing, setAssigningWing] = useState(false);
  const [deletingCertId, setDeletingCertId] = useState<string | null>(null);
  const [revokingWingId, setRevokingWingId] = useState<string | null>(null);

  const [promoteTierCode, setPromoteTierCode] = useState(
    pilot.membership?.tierCode ?? "A1_STUDENT",
  );
  const [promoting, setPromoting] = useState(false);

  const earnedWingDefinitionIds = useMemo(
    () => new Set(pilot.wings.map((wing) => wing.code)),
    [pilot.wings],
  );

  const assignableWings = useMemo(
    () =>
      wingDefinitions.filter(
        (def) => def.isActive && !earnedWingDefinitionIds.has(def.code),
      ),
    [wingDefinitions, earnedWingDefinitionIds],
  );

  const loadWingDefinitions = useCallback(async () => {
    if (!canAssignBadges) return;
    setLoadingWings(true);
    try {
      const res = await fetch("/api/admin/wings");
      const json = (await res.json()) as {
        definitions?: WingDefinitionDto[];
      };
      if (res.ok) {
        setWingDefinitions(json.definitions ?? []);
      }
    } catch {
      /* ignore */
    } finally {
      setLoadingWings(false);
    }
  }, [canAssignBadges]);

  useEffect(() => {
    void loadWingDefinitions();
  }, [loadWingDefinitions]);

  const statusBlocksPublic =
    status === "pending_review" ||
    status === "suspended" ||
    status === "rejected";

  useEffect(() => {
    setDisplayName(pilot.displayName);
    setLicenseNumber(pilot.licenseNumber);
    setLicenseCountry(pilot.licenseCountry ?? "");
    setBio(pilot.bio ?? "");
    setLocationCity(pilot.locationCity ?? "");
    setLocationRegion(pilot.locationRegion ?? "");
    setLocationCountry(pilot.locationCountry ?? "");
    setServiceRadiusKm(
      pilot.serviceRadiusKm != null ? String(pilot.serviceRadiusKm) : "",
    );
    setHourlyRateMin(
      pilot.hourlyRateMin != null ? String(pilot.hourlyRateMin) : "",
    );
    setHourlyRateMax(
      pilot.hourlyRateMax != null ? String(pilot.hourlyRateMax) : "",
    );
    setStatus(pilot.status);
    setIsPublic(pilot.isPublic);
    setIsFoundingPilot(pilot.isFoundingPilot);
    setPromoteTierCode(pilot.membership?.tierCode ?? "A1_STUDENT");
  }, [pilot]);

  function resetForm() {
    setDisplayName(pilot.displayName);
    setLicenseNumber(pilot.licenseNumber);
    setLicenseCountry(pilot.licenseCountry ?? "");
    setBio(pilot.bio ?? "");
    setLocationCity(pilot.locationCity ?? "");
    setLocationRegion(pilot.locationRegion ?? "");
    setLocationCountry(pilot.locationCountry ?? "");
    setServiceRadiusKm(
      pilot.serviceRadiusKm != null ? String(pilot.serviceRadiusKm) : "",
    );
    setHourlyRateMin(
      pilot.hourlyRateMin != null ? String(pilot.hourlyRateMin) : "",
    );
    setHourlyRateMax(
      pilot.hourlyRateMax != null ? String(pilot.hourlyRateMax) : "",
    );
    setStatus(pilot.status);
    setIsPublic(pilot.isPublic);
    setIsFoundingPilot(pilot.isFoundingPilot);
    setPromoteTierCode(pilot.membership?.tierCode ?? "A1_STUDENT");
    setError(null);
    setMessage(null);
  }

  async function handleSave(event: React.FormEvent) {
    event.preventDefault();
    setSaving(true);
    setError(null);
    setMessage(null);
    try {
      const radiusRaw = serviceRadiusKm.trim();
      const radius = radiusRaw ? parseOptionalNumber(serviceRadiusKm) : null;
      if (radiusRaw && (radius == null || radius < 0)) {
        setError("Service radius must be a whole number ≥ 0.");
        setSaving(false);
        return;
      }

      const res = await fetch(`/api/admin/users/${userId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          pilot: {
            displayName,
            licenseNumber,
            licenseCountry: licenseCountry.trim() || null,
            bio: bio.trim() || null,
            locationCity: locationCity.trim() || null,
            locationRegion: locationRegion.trim() || null,
            locationCountry: locationCountry.trim() || null,
            serviceRadiusKm: radius != null ? Math.round(radius) : null,
            hourlyRateMin: parseOptionalNumber(hourlyRateMin),
            hourlyRateMax: parseOptionalNumber(hourlyRateMax),
            status,
            isPublic: statusBlocksPublic ? false : isPublic,
            isFoundingPilot,
          },
        }),
      });
      const json = (await res.json()) as { error?: string };
      if (!res.ok) {
        setError(json.error ?? "Save failed.");
        return;
      }
      setMessage("Pilot profile saved.");
      setEditing(false);
      router.refresh();
    } catch {
      setError("Save failed.");
    } finally {
      setSaving(false);
    }
  }

  async function moderate(action: "approve" | "reject") {
    setModerating(true);
    setError(null);
    setMessage(null);
    try {
      const res = await fetch(`/api/admin/pilots/${pilot.profileId}/${action}`, {
        method: "POST",
      });
      const json = (await res.json()) as { error?: string };
      if (!res.ok) {
        setError(json.error ?? "Action failed.");
        return;
      }
      setMessage(
        action === "approve"
          ? "Pilot profile approved."
          : "Pilot profile rejected.",
      );
      router.refresh();
    } catch {
      setError("Action failed.");
    } finally {
      setModerating(false);
    }
  }

  async function handlePromoteGrade(event: React.FormEvent) {
    event.preventDefault();
    if (!canEdit) return;
    setPromoting(true);
    setError(null);
    setMessage(null);
    try {
      const res = await fetch(`/api/admin/pilots/${pilot.profileId}/grade`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ tierCode: promoteTierCode }),
      });
      const json = (await res.json()) as {
        error?: string;
        tierName?: string;
        pricingCode?: string;
        enrolled?: boolean;
      };
      if (!res.ok) {
        setError(json.error ?? "Could not update grade.");
        return;
      }
      const label = json.tierName ?? json.pricingCode ?? promoteTierCode;
      setMessage(
        json.enrolled
          ? `Membership enrolled at ${label}.`
          : `Grade set to ${label}.`,
      );
      router.refresh();
    } catch {
      setError("Could not update grade.");
    } finally {
      setPromoting(false);
    }
  }

  async function handleAssignOrgRole(event: React.FormEvent) {
    event.preventDefault();
    if (!canEdit || !orgRole) return;
    setOrgBusy(true);
    setError(null);
    setMessage(null);
    try {
      const res = await fetch(`/api/admin/pilots/${pilot.profileId}/org-roles`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          role: orgRole,
          unitLabel: orgUnitLabel.trim() || undefined,
          groupId: orgGroupId || undefined,
          squadronId: orgSquadronId || undefined,
          flightId: orgFlightId || undefined,
          note: orgNote.trim() || undefined,
        }),
      });
      const json = (await res.json()) as { error?: string; message?: string };
      if (!res.ok) {
        setError(json.error ?? "Could not assign role.");
        return;
      }
      setMessage(
        json.message ??
          "Position assigned. If staff access changed, ask them to sign out and back in once, then use Pilot | Management.",
      );
      setOrgUnitLabel("");
      setOrgGroupId("");
      setOrgSquadronId("");
      setOrgFlightId("");
      setOrgNote("");
      router.refresh();
    } catch {
      setError("Could not assign role.");
    } finally {
      setOrgBusy(false);
    }
  }

  async function handleRevokeOrgRole(appointmentId: string) {
    if (!canEdit) return;
    if (!window.confirm("Remove this organizational appointment?")) return;
    setOrgBusy(true);
    setError(null);
    setMessage(null);
    try {
      const res = await fetch(
        `/api/admin/pilots/${pilot.profileId}/org-roles?appointmentId=${encodeURIComponent(appointmentId)}`,
        { method: "DELETE" },
      );
      const json = (await res.json()) as { error?: string; message?: string };
      if (!res.ok) {
        setError(json.error ?? "Could not remove role.");
        return;
      }
      setMessage(json.message ?? "Appointment removed.");
      router.refresh();
    } catch {
      setError("Could not remove role.");
    } finally {
      setOrgBusy(false);
    }
  }

  async function handleAssignWing(event: React.FormEvent) {
    event.preventDefault();
    if (!assignWingId) return;
    setAssigningWing(true);
    setError(null);
    setMessage(null);
    try {
      const res = await fetch("/api/admin/wings", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          pilotProfileId: pilot.profileId,
          wingDefinitionId: assignWingId,
          note: assignNote.trim() || undefined,
        }),
      });
      const json = (await res.json()) as { error?: string; created?: boolean };
      if (!res.ok) {
        setError(json.error ?? "Failed to assign wing.");
        return;
      }
      setMessage(
        json.created === false
          ? "Pilot already has this wing."
          : "Wing / badge assigned.",
      );
      setAssignWingId("");
      setAssignNote("");
      router.refresh();
    } catch {
      setError("Failed to assign wing.");
    } finally {
      setAssigningWing(false);
    }
  }

  async function handleDeleteCertificate(certificateId: string) {
    if (
      !window.confirm(
        "Delete this issued certificate? It is removed from this pilot’s account and public profile. The template stays in the catalog.",
      )
    ) {
      return;
    }
    setDeletingCertId(certificateId);
    setError(null);
    setMessage(null);
    try {
      const res = await fetch(`/api/admin/certificates/${certificateId}`, {
        method: "DELETE",
      });
      const json = (await res.json()) as { error?: string };
      if (!res.ok) {
        setError(json.error ?? "Failed to delete certificate.");
        return;
      }
      setMessage("Certificate deleted from the pilot account and public profile.");
      router.refresh();
    } catch {
      setError("Failed to delete certificate.");
    } finally {
      setDeletingCertId(null);
    }
  }

  async function handleRevokeWing(wingId: string, wingTitle: string) {
    if (!canAssignBadges) return;
    if (
      !window.confirm(
        `Revoke "${wingTitle}" from this pilot? It will be removed from their profile.`,
      )
    ) {
      return;
    }
    setRevokingWingId(wingId);
    setError(null);
    setMessage(null);
    try {
      const res = await fetch(`/api/admin/wings/${wingId}`, {
        method: "DELETE",
      });
      const json = (await res.json()) as { error?: string };
      if (!res.ok) {
        setError(json.error ?? "Failed to revoke wing.");
        return;
      }
      setMessage(`Revoked "${wingTitle}".`);
      router.refresh();
    } catch {
      setError("Failed to revoke wing.");
    } finally {
      setRevokingWingId(null);
    }
  }

  const effectiveCommission =
    pilot.commission?.overrideEnabled && pilot.commission.overridePercent != null
      ? pilot.commission.overridePercent
      : pilot.commission?.defaultPercent ?? null;

  const profileHeading = "Pilot profile";
  const editProfileLabel = "Edit pilot profile";

  const orgRolesSection = (
      <section
        className="admin-member-section admin-ops-bracket-card"
        aria-labelledby="org-roles-heading"
      >
        <h2 id="org-roles-heading" className="admin-member-section-title">
          Organizational roles
        </h2>
        <p className="admin-personnel-edit-hint">
          Appoint this pilot to a Group / Squadron / Flight post. They keep the
          same login. After elevation they use the top-bar{" "}
          <strong>Pilot | Management</strong> toggle — no second account.
        </p>
        {orgTree.length === 0 ? (
          <p className="admin-personnel-edit-hint" role="status">
            Org tree not loaded yet. Refresh the page if Group options stay empty.
          </p>
        ) : null}
        {pilot.orgAppointments.length === 0 ? (
          <p className="admin-member-empty">No organizational appointments yet.</p>
        ) : (
          <ul className="admin-member-list admin-member-org-list">
            {pilot.orgAppointments.map((appointment) => (
              <li key={appointment.id} className="admin-member-org-item">
                <div className="admin-member-org-item-copy">
                  <p className="admin-member-org-item-title">
                    {appointment.label}
                    {appointment.unitLabel ? (
                      <span className="admin-member-org-item-unit">
                        {" "}
                        · {appointment.unitLabel}
                      </span>
                    ) : null}
                  </p>
                  <p className="admin-member-org-item-meta">
                    Staff access:{" "}
                    {appointment.accessLevel === "none"
                      ? "none (pilot only)"
                      : appointment.accessLevel}
                    {appointment.note ? ` · ${appointment.note}` : ""}
                  </p>
                </div>
                {canEdit ? (
                  <button
                    type="button"
                    className="admin-personnel-action admin-personnel-action--danger"
                    disabled={orgBusy}
                    onClick={() => void handleRevokeOrgRole(appointment.id)}
                  >
                    Remove
                  </button>
                ) : null}
              </li>
            ))}
          </ul>
        )}
        {canEdit ? (
          <form
            className="admin-pilot-wing-assign admin-member-org-assign"
            onSubmit={handleAssignOrgRole}
          >
            <p className="admin-member-org-step-label">Assign a position</p>
            <div className="admin-pilot-wing-assign-fields admin-member-org-assign-fields">
              <label className="admin-personnel-edit-field">
                <span>1. Position</span>
                <select
                  value={orgRole}
                  onChange={(e) =>
                    setOrgRole(e.target.value as ProviderOrgRole)
                  }
                  disabled={orgBusy}
                  required
                >
                  {PROVIDER_ORG_ROLE_DEFINITIONS.map((entry) => (
                    <option
                      key={entry.role}
                      value={entry.role}
                      disabled={
                        entry.assignableBy === "super_admin" && !isSuperAdmin
                      }
                    >
                      {entry.label}
                      {entry.assignableBy === "super_admin" && !isSuperAdmin
                        ? " (Super Admin only)"
                        : ""}
                    </option>
                  ))}
                </select>
              </label>
              <label className="admin-personnel-edit-field">
                <span>2. Group</span>
                <select
                  value={orgGroupId}
                  onChange={(e) => {
                    setOrgGroupId(e.target.value);
                    setOrgSquadronId("");
                    setOrgFlightId("");
                  }}
                  disabled={orgBusy || orgTree.length === 0}
                  required
                >
                  <option value="">Select group</option>
                  {orgTree.map((group) => (
                    <option key={group.id} value={group.id}>
                      {group.name}
                    </option>
                  ))}
                </select>
              </label>
              <label className="admin-personnel-edit-field">
                <span>3. Squadron</span>
                <select
                  value={orgSquadronId}
                  onChange={(e) => {
                    setOrgSquadronId(e.target.value);
                    setOrgFlightId("");
                  }}
                  disabled={orgBusy || !orgGroupId}
                >
                  <option value="">Select squadron (recommended)</option>
                  {orgSquadrons.map((squadron) => (
                    <option key={squadron.id} value={squadron.id}>
                      {squadron.name}
                    </option>
                  ))}
                </select>
              </label>
              <label className="admin-personnel-edit-field">
                <span>4. Flight</span>
                <select
                  value={orgFlightId}
                  onChange={(e) => setOrgFlightId(e.target.value)}
                  disabled={orgBusy || !orgSquadronId}
                >
                  <option value="">Optional — city flight</option>
                  {orgFlights.map((flight) => (
                    <option key={flight.id} value={flight.id}>
                      {flight.name}
                    </option>
                  ))}
                </select>
              </label>
              <label className="admin-personnel-edit-field">
                <span>Note (optional)</span>
                <input
                  type="text"
                  value={orgNote}
                  onChange={(e) => setOrgNote(e.target.value)}
                  disabled={orgBusy}
                  placeholder="Internal note for ops"
                />
              </label>
            </div>
            {selectedOrgRoleDef ? (
              <p className="admin-member-org-access-preview" role="status">
                This position grants: <strong>{selectedOrgAccessLabel}</strong>.
                {selectedOrgRoleDef.role === "squadron_commander"
                  ? " Squadron Commanders with grade A-4+ can vote on disputes."
                  : ""}{" "}
                Ask the member to sign out and back in once if the Pilot |
                Management toggle does not appear immediately.
              </p>
            ) : null}
            <details className="admin-member-org-advanced">
              <summary>Advanced — custom unit label</summary>
              <label className="admin-personnel-edit-field">
                <span>Unit label override</span>
                <input
                  type="text"
                  value={orgUnitLabel}
                  onChange={(e) => setOrgUnitLabel(e.target.value)}
                  disabled={orgBusy}
                  placeholder="Leave blank to use Group · Squadron · Flight"
                />
              </label>
            </details>
            <button
              type="submit"
              className="admin-personnel-edit-save"
              disabled={orgBusy || !orgRole || !orgGroupId}
            >
              {orgBusy ? "Saving…" : "Assign position"}
            </button>
          </form>
        ) : null}
        {error ? (
          <p className="admin-personnel-edit-error" role="alert">
            {error}
          </p>
        ) : null}
        {message ? (
          <p className="admin-pilot-profile-message" role="status">
            {message}
          </p>
        ) : null}
      </section>
  );

  if (elevatedStaff) {
    return (
      <div className="admin-member-pilot-stack">{orgRolesSection}</div>
    );
  }

  return (
    <div className="admin-member-pilot-stack">
      <section
        className="admin-member-section admin-ops-bracket-card admin-pilot-profile-actions"
        aria-label="Pilot moderation"
      >
        <div className="admin-pilot-profile-actions-row">
          <PilotStatusBadge status={status as PilotProfileStatus} />
          {pilot.pendingVerifications > 0 ? (
            <Link
              href="/dashboard/admin/verifications"
              className="admin-member-chip admin-member-chip--link"
            >
              {pilot.pendingVerifications} verification
              {pilot.pendingVerifications === 1 ? "" : "s"} pending
            </Link>
          ) : null}
        </div>
        <div className="admin-pilot-profile-actions-row">
          {pilot.status === "pending_review" && canEdit ? (
            <>
              <button
                type="button"
                className="admin-personnel-edit-save"
                disabled={moderating}
                onClick={() => void moderate("approve")}
              >
                Approve profile
              </button>
              <button
                type="button"
                className="admin-personnel-btn-outline"
                disabled={moderating}
                onClick={() => void moderate("reject")}
              >
                Reject
              </button>
              <a
                href="/dashboard/admin/pilots"
                className="admin-personnel-action"
              >
                Open approval queue
              </a>
            </>
          ) : null}
          {pilot.status === "draft" && canEdit ? (
            <p className="admin-member-empty">
              Profile is still draft (onboarding incomplete). Approve becomes
              available after the pilot submits for review. Queue:{" "}
              <a href="/dashboard/admin/pilots">Pilot Approvals</a>
            </p>
          ) : null}
          {canEdit && !editing ? (
            <button
              type="button"
              className="admin-personnel-btn-outline"
              onClick={() => {
                resetForm();
                setEditing(true);
              }}
            >
              {editProfileLabel}
            </button>
          ) : null}
          {pilot.isPublic && isPublicPilotProfileEnabled() ? (
            <Link
              href={`/pilots/${pilot.profileId}`}
              className="admin-personnel-action"
              target="_blank"
              rel="noreferrer"
            >
              Public listing ↗
            </Link>
          ) : null}
          {pilot.commission ? (
            <Link
              href={`/dashboard/admin/settings?pilot=${pilot.profileId}#custom-pilot-rates`}
              className="admin-personnel-action"
            >
              Commission settings
            </Link>
          ) : null}
          <Link
            href={`/dashboard/admin/certificates?pilot=${pilot.profileId}`}
            className="admin-personnel-action"
          >
            Issue certificate
          </Link>
          <Link
            href={`/dashboard/admin/achievements?pilot=${pilot.profileId}`}
            className="admin-personnel-action"
          >
            Badge catalog
          </Link>
        </div>
        {error ? (
          <p className="admin-personnel-edit-error" role="alert">
            {error}
          </p>
        ) : null}
        {message ? (
          <p className="admin-pilot-profile-message" role="status">
            {message}
          </p>
        ) : null}
      </section>

      {editing ? (
        <section
          className="admin-member-section admin-ops-bracket-card"
          data-stack="profile"
        >
          <h2 className="admin-member-section-title">Edit pilot profile</h2>
          <form className="admin-pilot-profile-form" onSubmit={handleSave}>
            <div className="admin-pilot-profile-form-grid">
              <label className="admin-personnel-edit-field">
                <span>Display name</span>
                <input
                  value={displayName}
                  onChange={(e) => setDisplayName(e.target.value)}
                  required
                  disabled={saving}
                />
              </label>
              <label className="admin-personnel-edit-field">
                <span>License number</span>
                <input
                  value={licenseNumber}
                  onChange={(e) => setLicenseNumber(e.target.value)}
                  required
                  disabled={saving}
                />
              </label>
              <label className="admin-personnel-edit-field">
                <span>License country</span>
                <CountrySelect
                  id="admin-pilot-license-country"
                  value={licenseCountry}
                  onChange={setLicenseCountry}
                  disabled={saving}
                  allowEmpty
                />
              </label>
              <label className="admin-personnel-edit-field">
                <span>Profile status</span>
                <select
                  value={status}
                  onChange={(e) => setStatus(e.target.value)}
                  disabled={saving}
                >
                  {PILOT_PROFILE_STATUSES.map((value) => (
                    <option key={value} value={value}>
                      {PILOT_STATUS_LABELS[value]}
                    </option>
                  ))}
                </select>
              </label>
              <label className="admin-personnel-edit-field">
                <span>City</span>
                <input
                  value={locationCity}
                  onChange={(e) => setLocationCity(e.target.value)}
                  disabled={saving}
                  autoComplete="address-level2"
                />
              </label>
              <label className="admin-personnel-edit-field">
                <span>Region / state</span>
                <RegionSelect
                  id="admin-pilot-location-region"
                  country={locationCountry}
                  value={locationRegion}
                  onChange={setLocationRegion}
                  disabled={saving}
                />
              </label>
              <label className="admin-personnel-edit-field">
                <span>Country</span>
                <CountrySelect
                  id="admin-pilot-location-country"
                  value={locationCountry}
                  onChange={(next) => {
                    setLocationCountry(next);
                    setLocationRegion("");
                  }}
                  disabled={saving}
                  allowEmpty
                />
              </label>
              <label className="admin-personnel-edit-field">
                <span>Service radius (km)</span>
                <select
                  value={serviceRadiusKm}
                  onChange={(e) => setServiceRadiusKm(e.target.value)}
                  disabled={saving}
                >
                  <option value="">Select radius</option>
                  {serviceRadiusKm &&
                  !(SERVICE_RADIUS_KM_OPTIONS as readonly number[]).includes(
                    Number(serviceRadiusKm),
                  ) ? (
                    <option value={serviceRadiusKm}>{serviceRadiusKm} km</option>
                  ) : null}
                  {SERVICE_RADIUS_KM_OPTIONS.map((km) => (
                    <option key={km} value={String(km)}>
                      {km} km
                    </option>
                  ))}
                </select>
              </label>
              <label className="admin-personnel-edit-field">
                <span>Hourly rate min ($)</span>
                <input
                  type="number"
                  min={0}
                  step={0.01}
                  value={hourlyRateMin}
                  onChange={(e) => setHourlyRateMin(e.target.value)}
                  disabled={saving}
                />
              </label>
              <label className="admin-personnel-edit-field">
                <span>Hourly rate max ($)</span>
                <input
                  type="number"
                  min={0}
                  step={0.01}
                  value={hourlyRateMax}
                  onChange={(e) => setHourlyRateMax(e.target.value)}
                  disabled={saving}
                />
              </label>
            </div>
            <label className="admin-personnel-edit-field admin-pilot-profile-bio">
              <span>Bio</span>
              <textarea
                value={bio}
                onChange={(e) => setBio(e.target.value)}
                rows={4}
                disabled={saving}
              />
            </label>
            <label className="admin-personnel-edit-check">
              <input
                type="checkbox"
                checked={isPublic}
                onChange={(e) => setIsPublic(e.target.checked)}
                disabled={saving || statusBlocksPublic}
              />
              Public directory listing
            </label>
            <label className="admin-personnel-edit-check">
              <input
                type="checkbox"
                checked={isFoundingPilot}
                onChange={(e) => setIsFoundingPilot(e.target.checked)}
                disabled={saving}
              />
              Founding Pilot badge
            </label>
            <footer className="admin-pilot-profile-form-foot">
              <button
                type="button"
                className="admin-personnel-action"
                onClick={() => {
                  resetForm();
                  setEditing(false);
                }}
                disabled={saving}
              >
                Cancel
              </button>
              <button
                type="submit"
                className="admin-personnel-edit-save"
                disabled={saving}
              >
                {saving ? "Saving…" : "Save pilot profile"}
              </button>
            </footer>
          </form>
        </section>
      ) : (
        <section
          className="admin-member-section admin-ops-bracket-card"
          data-stack="profile"
        >
          <h2 className="admin-member-section-title">{profileHeading}</h2>
          <dl className="admin-member-grid">
            <Field label="Display name" value={pilot.displayName} />
            <Field label="License #" value={pilot.licenseNumber} />
            <Field label="License country" value={pilot.licenseCountry} />
            <Field
              label="Public listing"
              value={pilot.isPublic ? "Yes" : "No"}
            />
            <Field
              label="Founding Pilot"
              value={pilot.isFoundingPilot ? "Yes" : "No"}
            />
            <Field
              label="Location"
              value={[pilot.locationCity, pilot.locationRegion, pilot.locationCountry]
                .filter(Boolean)
                .join(", ")}
            />
            <Field
              label="Service radius"
              value={
                pilot.serviceRadiusKm != null
                  ? `${pilot.serviceRadiusKm} km`
                  : null
              }
            />
            <Field
              label="Hourly rate"
              value={
                pilot.hourlyRateMin != null || pilot.hourlyRateMax != null
                  ? `$${pilot.hourlyRateMin ?? "—"} – $${pilot.hourlyRateMax ?? "—"}`
                  : null
              }
            />
            <Field
              label="Onboarding"
              value={formatDate(pilot.onboardingCompletedAt)}
            />
            {pilot.servicesOffered.length ? (
              <Field
                label="Services"
                value={pilot.servicesOffered.join(", ")}
              />
            ) : null}
            {effectiveCommission != null ? (
              <Field
                label="Commission"
                value={
                  pilot.commission?.overrideEnabled
                    ? `${effectiveCommission}% (custom override)`
                    : `${effectiveCommission}% (grade default)`
                }
              />
            ) : null}
          </dl>
          {pilot.bio ? <p className="admin-member-bio">{pilot.bio}</p> : null}
        </section>
      )}

      <div
        className="admin-member-split admin-member-membership-row"
        data-stack="membership"
      >
        <section className="admin-member-section admin-ops-bracket-card">
          <h2 className="admin-member-section-title">Membership</h2>
          {pilot.membership ? (
            <dl className="admin-member-grid">
              <Field
                label="Grade"
                value={`${pilot.membership.tierName} (${
                  TIER_CODE_TO_PRICING_PLAN_CODE[pilot.membership.tierCode] ??
                  pilot.membership.tierCode
                })`}
              />
              <Field label="Subscription" value={pilot.membership.status} />
              <Field
                label="Can bid"
                value={pilot.membership.canApply ? "Yes" : "No"}
              />
              <Field
                label="Instructor"
                value={pilot.membership.instructorEligible ? "Eligible" : "No"}
              />
              <Field
                label="Job visibility delay"
                value={`${pilot.membership.jobVisibilityDelayHours}h`}
              />
              <Field
                label="Period ends"
                value={formatDate(pilot.membership.periodEnd)}
              />
            </dl>
          ) : (
            <p className="admin-member-empty">No active membership.</p>
          )}

          {canEdit ? (
            <form
              className="admin-pilot-wing-assign"
              onSubmit={handlePromoteGrade}
            >
              <p className="admin-personnel-edit-hint">
                Manually promote or set this pilot&apos;s grade. A-1 through A-6
                are available to staff with edit access.
                {isSuperAdmin
                  ? " A-7–A-10 are invitation-only and may be assigned by Super Admin."
                  : " A-7–A-10 are invitation-only (Super Admin only)."}
              </p>
              <div className="admin-pilot-wing-assign-fields">
                <label className="admin-personnel-edit-field">
                  <span>Grade</span>
                  <select
                    value={promoteTierCode}
                    onChange={(e) => setPromoteTierCode(e.target.value)}
                    disabled={promoting}
                    required
                  >
                    {LIVE_MEMBERSHIP_TIER_DEFINITIONS.map((tier) => {
                      const pricing =
                        TIER_CODE_TO_PRICING_PLAN_CODE[tier.code] ?? tier.code;
                      return (
                        <option key={tier.code} value={tier.code}>
                          {pricing} — {tier.name.replace(/^A-\d+\s/, "")}
                        </option>
                      );
                    })}
                    {HONORARY_GRADE_OPTIONS.map((grade) => (
                      <option
                        key={grade.pricingCode}
                        value={grade.tierCode}
                        disabled={!isSuperAdmin}
                      >
                        {grade.pricingCode} — {grade.title}
                        {isSuperAdmin ? "" : " (Super Admin only)"}
                      </option>
                    ))}
                  </select>
                </label>
              </div>
              <button
                type="submit"
                className="admin-personnel-edit-save"
                disabled={
                  promoting ||
                  (pilot.membership?.tierCode != null &&
                    promoteTierCode === pilot.membership.tierCode)
                }
              >
                {promoting ? "Updating…" : "Set grade"}
              </button>
            </form>
          ) : null}
        </section>

        <section
          className="admin-member-stats-panel"
          aria-label="Pilot activity"
        >
          {[
            ["Applications", pilot.counts.applications],
            ["Bookings", pilot.counts.bookings],
            ["Certificates", pilot.counts.certificates],
            ["Reviews", pilot.counts.reviews],
          ].map(([label, value]) => (
            <article
              key={label as string}
              className="admin-member-stat admin-ops-bracket-card"
            >
              <span className="admin-member-stat-accent" aria-hidden />
              <p className="admin-member-stat-label">{label}</p>
              <p className="admin-member-stat-value">{value}</p>
            </article>
          ))}
        </section>
      </div>

      {orgRolesSection}

      <div className="admin-member-split">
        <section className="admin-member-section admin-ops-bracket-card">
          <h2 className="admin-member-section-title">Wings &amp; badges</h2>
          {pilot.wings.length ? (
            <ul className="admin-member-list admin-member-wing-list">
              {pilot.wings.map((wing) => (
                <li key={wing.id} className="admin-member-wing-row">
                  <div>
                    <strong>{wing.title}</strong>
                    <span>
                      {wing.code} · {formatDate(wing.earnedAt)}
                    </span>
                  </div>
                  {canAssignBadges ? (
                    <button
                      type="button"
                      className="admin-personnel-action admin-personnel-action--danger"
                      disabled={revokingWingId === wing.id}
                      onClick={() => void handleRevokeWing(wing.id, wing.title)}
                    >
                      {revokingWingId === wing.id ? "Revoking…" : "Revoke"}
                    </button>
                  ) : null}
                </li>
              ))}
            </ul>
          ) : (
            <p className="admin-member-empty">No wings or badges awarded yet.</p>
          )}

          {canAssignBadges ? (
            <form
              className="admin-pilot-wing-assign"
              onSubmit={handleAssignWing}
            >
              <p className="admin-personnel-edit-hint">
                Assign a wing or badge from the catalog to this pilot.
              </p>
              <div className="admin-pilot-wing-assign-fields">
                <label className="admin-personnel-edit-field">
                  <span>Wing / badge</span>
                  <select
                    value={assignWingId}
                    onChange={(e) => setAssignWingId(e.target.value)}
                    disabled={assigningWing || loadingWings}
                    required
                  >
                    <option value="">
                      {loadingWings ? "Loading…" : "Select wing or badge…"}
                    </option>
                    {assignableWings.map((def) => (
                      <option key={def.id} value={def.id}>
                        {def.title} ({def.code})
                      </option>
                    ))}
                  </select>
                </label>
                <label className="admin-personnel-edit-field">
                  <span>Note (optional)</span>
                  <input
                    value={assignNote}
                    onChange={(e) => setAssignNote(e.target.value)}
                    placeholder="Reason for manual award"
                    disabled={assigningWing}
                  />
                </label>
              </div>
              <button
                type="submit"
                className="admin-personnel-edit-save"
                disabled={assigningWing || !assignWingId}
              >
                {assigningWing ? "Assigning…" : "Assign wing / badge"}
              </button>
            </form>
          ) : null}
        </section>

        <section className="admin-member-section admin-ops-bracket-card">
          <h2 className="admin-member-section-title">Issued certificates</h2>
          <p className="admin-personnel-edit-hint">
            Templates live in the certificate engine. Issuing creates a copy on
            this pilot. Delete removes that copy everywhere.
          </p>
          {pilot.issuedCertificates.length ? (
            <ul className="admin-member-list admin-member-cert-list">
              {pilot.issuedCertificates.map((cert) => (
                <li key={cert.id} className="admin-member-cert-row">
                  <div>
                    <strong>{cert.templateName}</strong>
                    <span>
                      {cert.certificateNumber} · {formatDate(cert.issuedAt)}
                    </span>
                  </div>
                  {canEdit ? (
                    <button
                      type="button"
                      className="admin-personnel-action admin-personnel-action--danger"
                      disabled={deletingCertId === cert.id}
                      onClick={() => void handleDeleteCertificate(cert.id)}
                    >
                      {deletingCertId === cert.id ? "Deleting…" : "Delete"}
                    </button>
                  ) : null}
                </li>
              ))}
            </ul>
          ) : (
            <p className="admin-member-empty">No certificates issued to this pilot.</p>
          )}
          <Link
            href={`/dashboard/admin/certificates?pilot=${pilot.profileId}`}
            className="admin-personnel-action"
          >
            Issue from certificate engine
          </Link>
        </section>

        <section className="admin-member-section admin-ops-bracket-card">
          <h2 className="admin-member-section-title">Recent proposals</h2>
          {pilot.recentApplications.length ? (
            <ul className="admin-member-list">
              {pilot.recentApplications.map((app) => (
                <li key={app.id}>
                  <strong>{app.jobTitle}</strong>
                  <span>
                    {app.status} · {app.currency}{" "}
                    {app.proposedAmount.toLocaleString()} ·{" "}
                    {formatDate(app.submittedAt)}
                  </span>
                </li>
              ))}
            </ul>
          ) : (
            <p className="admin-member-empty">No proposals yet.</p>
          )}
        </section>
      </div>
    </div>
  );
}

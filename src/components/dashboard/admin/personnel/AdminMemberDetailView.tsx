"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useState } from "react";
import { AdminClientMemberProfile } from "@/components/dashboard/admin/personnel/AdminClientMemberProfile";
import { AdminPersonnelEditModal } from "@/components/dashboard/admin/personnel/AdminPersonnelEditModal";
import { AdminPilotMemberProfile } from "@/components/dashboard/admin/personnel/AdminPilotMemberProfile";
import type { AdminMemberDetailDto } from "@/lib/admin/member-detail";
import { AdminChargebackEvidence } from "@/components/dashboard/admin/personnel/AdminChargebackEvidence";

type AdminMemberDetailViewProps = {
  member: AdminMemberDetailDto;
  canEdit: boolean;
  canAssignBadges?: boolean;
  isSuperAdmin?: boolean;
};

function formatDate(iso: string | null | undefined): string {
  if (!iso) return "—";
  return new Date(iso).toLocaleDateString("en-US", {
    year: "numeric",
    month: "short",
    day: "numeric",
  });
}

export function AdminMemberDetailView({
  member,
  canEdit,
  canAssignBadges = false,
  isSuperAdmin = false,
}: AdminMemberDetailViewProps) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const [editOpen, setEditOpen] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [deleteError, setDeleteError] = useState<string | null>(null);
  const [deleteNotice, setDeleteNotice] = useState<string | null>(null);
  const { account, pilotDetail, clientDetail, deletionGrace } = member;
  const graceDays = deletionGrace?.days ?? 30;

  const backHref =
    searchParams.get("from") === "pilots" ||
    searchParams.get("role") === "pilot"
      ? "/dashboard/admin/users?role=pilot"
      : searchParams.get("from") === "clients" ||
          searchParams.get("role") === "client"
        ? "/dashboard/admin/users?role=client"
        : "/dashboard/admin/users";

  const canHardDelete =
    canEdit &&
    (account.role === "pilot" ||
      account.role === "client" ||
      (isSuperAdmin &&
        (account.role === "admin" || account.role === "moderator")));

  async function handleDeleteAccount() {
    if (!canHardDelete) return;
    const isMember =
      account.role === "pilot" || account.role === "client";
    if (
      !window.confirm(
        isMember
          ? `Deactivate ${member.displayName} (${account.email})?\n\nThey enter a ${graceDays}-day grace period and can reactivate by signing in. If not reactivated, the account is permanently deleted automatically.`
          : `Permanently delete ${member.displayName} (${account.email})?\n\nThis removes the login and related profile data. This cannot be undone.`,
      )
    ) {
      return;
    }
    setDeleting(true);
    setDeleteError(null);
    setDeleteNotice(null);
    try {
      const endpoint =
        account.role === "admin" || account.role === "moderator"
          ? `/api/admin/management-users/${account.id}`
          : `/api/admin/users/${account.id}`;
      const res = await fetch(endpoint, { method: "DELETE" });
      const json = (await res.json()) as {
        error?: string;
        mode?: "soft" | "hard";
        graceDays?: number;
      };
      if (!res.ok) {
        setDeleteError(json.error ?? "Failed to delete account.");
        return;
      }
      if (json.mode === "soft") {
        const days = json.graceDays ?? graceDays;
        setDeleteNotice(
          `Account deactivated. Member can reactivate by signing in within ${days} days; otherwise it is permanently deleted.`,
        );
        router.refresh();
        return;
      }
      router.push(backHref);
      router.refresh();
    } catch {
      setDeleteError("Failed to delete account.");
    } finally {
      setDeleting(false);
    }
  }

  const isPilotMember = Boolean(pilotDetail);
  const isClientMember = Boolean(clientDetail) && !pilotDetail;
  /** Moderator/Admin org appointment = platform officer (not a marketplace pilot). */
  const isPlatformOfficer =
    Boolean(pilotDetail) &&
    (account.role === "admin" || account.role === "moderator") &&
    pilotDetail!.orgAppointments.some(
      (row) =>
        row.accessLevel === "admin" || row.accessLevel === "moderator",
    );
  const eyebrow = isPlatformOfficer
    ? "STAFF PROFILE"
    : isPilotMember
      ? "PILOT PROFILE"
      : isClientMember
        ? "CLIENT PROFILE"
        : member.roleLabel.toUpperCase();
  const heroDesc = isPlatformOfficer
    ? "Platform officer. Manage appointment and dashboard access. Grades apply to Pilot accounts only."
    : isPilotMember
      ? "Moderate the profile, manage membership and organizational roles, and assign wings or badges."
      : isClientMember
        ? "Manage client details, preferences, jobs, bookings, disputes, and messages."
        : "Member account overview.";

  return (
    <div className="admin-member-detail">
      <div className="admin-member-detail-nav">
        <Link href={backHref} className="admin-personnel-action">
          ← Back to directory
        </Link>
        <div className="admin-member-detail-nav-actions">
          {canEdit ? (
            <button
              type="button"
              className="admin-personnel-btn-outline"
              onClick={() => setEditOpen(true)}
            >
              Account settings
            </button>
          ) : null}
          {canHardDelete ? (
            <button
              type="button"
              className="admin-personnel-action admin-personnel-action--danger"
              disabled={deleting}
              onClick={() => void handleDeleteAccount()}
            >
              {deleting
                ? "Working…"
                : account.role === "pilot" || account.role === "client"
                  ? `Deactivate (${graceDays}-day grace)`
                  : "Delete account"}
            </button>
          ) : null}
        </div>
      </div>
      {account.status === "deactivated" &&
      deletionGrace?.elapsedPercent != null ? (
        <p className="admin-personnel-banner-success" role="status">
          Grace period {deletionGrace.elapsedPercent}% elapsed
          {deletionGrace.remainingPercent != null
            ? ` · ${deletionGrace.remainingPercent}% remaining`
            : ""}{" "}
          ({graceDays} days total).
        </p>
      ) : null}
      {deleteError ? (
        <p className="admin-personnel-banner-error" role="alert">
          {deleteError}
        </p>
      ) : null}
      {deleteNotice ? (
        <p className="admin-personnel-banner-success" role="status">
          {deleteNotice}
        </p>
      ) : null}

      <header className="admin-member-detail-hero admin-ops-bracket-card">
        <div className="admin-ops-hero-glow" aria-hidden />
        <div className="admin-member-detail-hero-inner">
          <div className="admin-member-detail-hero-copy">
            <p className="admin-ops-eyebrow">{eyebrow}</p>
            <h1 className="admin-member-detail-title">{member.displayName}</h1>
            <p className="admin-member-detail-sub">{account.email}</p>
            {account.memberNumber ? (
              <p className="admin-member-detail-sub">
                Member #{account.memberNumber}
              </p>
            ) : null}
            <p className="admin-member-detail-desc">{heroDesc}</p>
            <div className="admin-member-detail-badges">
              <span className="admin-member-chip">{member.roleLabel}</span>
              <span className="admin-member-chip">
                Access: {account.role.replace(/_/g, " ")}
              </span>
              <span className="admin-member-chip">Login: {account.status}</span>
              {pilotDetail && !isPlatformOfficer ? (
                <span className="admin-member-chip">
                  Profile: {pilotDetail.status}
                </span>
              ) : null}
              {clientDetail ? (
                <span className="admin-member-chip">
                  Client: {clientDetail.status}
                </span>
              ) : null}
              <span className="admin-member-chip">
                Joined {formatDate(account.createdAt)}
              </span>
            </div>
            {account.moderationNote ? (
              <p className="admin-member-moderation" role="note">
                Moderation note: {account.moderationNote}
              </p>
            ) : null}
          </div>
        </div>
      </header>

      {pilotDetail ? (
        <AdminPilotMemberProfile
          userId={account.id}
          pilot={pilotDetail}
          canEdit={canEdit}
          canAssignBadges={canAssignBadges}
          isSuperAdmin={isSuperAdmin}
          elevatedStaff={isPlatformOfficer}
        />
      ) : null}

      {clientDetail ? (
        <AdminClientMemberProfile
          userId={account.id}
          client={clientDetail}
          canEdit={canEdit}
          accountStatus={account.status}
        />
      ) : null}

      {!pilotDetail && !clientDetail ? (
        <p className="admin-member-empty">
          This account has no pilot or client profile yet.
        </p>
      ) : null}

      <AdminChargebackEvidence member={member} />

      <AdminPersonnelEditModal
        open={editOpen}
        userId={account.id}
        onClose={() => setEditOpen(false)}
        onSaved={() => router.refresh()}
      />

      <p className="admin-member-detail-foot">
        <Link href={backHref}>Return to Fleet &amp; Personnel</Link>
      </p>
    </div>
  );
}

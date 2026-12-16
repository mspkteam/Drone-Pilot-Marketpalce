"use client";

import Link from "next/link";
import { signOut } from "next-auth/react";
import { useCallback, useEffect, useState } from "react";
import {
  clientDtoToFormState,
  clientFormToPayload,
  type ClientFormState,
} from "@/components/client/ClientProfileFormFields";
import { PilotDeactivateModal } from "@/components/dashboard/pilot/settings/PilotDeactivateModal";
import {
  CLIENT_NOTIFICATION_DEFAULTS,
  CLIENT_NOTIFICATION_ROWS,
  notificationPreferencesFromProfile,
  type ClientNotificationPreferences,
} from "@/lib/client/settings-notifications";
import { AccountTwoFactorPanel } from "@/components/account/AccountTwoFactorPanel";
import { CountrySelect } from "@/components/ui/CountrySelect";
import { RegionSelect } from "@/components/ui/RegionSelect";
import { PasswordField } from "@/components/ui/PasswordField";
import { DEFAULT_COUNTRY } from "@/lib/geo/countries";
import type { AccountDto } from "@/types/account";
import type { ClientProfileDto } from "@/types/client";
import { ClientSettingsToggle } from "./ClientSettingsToggle";

const ROLE_LABEL = "Client";

export function ClientAccountSettings() {
  const [account, setAccount] = useState<AccountDto | null>(null);
  const [profileForm, setProfileForm] = useState<ClientFormState | null>(null);
  const [notifications, setNotifications] = useState<ClientNotificationPreferences>(
    () => ({ ...CLIENT_NOTIFICATION_DEFAULTS }),
  );
  const [tax, setTax] = useState({ legalName: "", taxId: "", taxIdRequired: false });
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [changingPassword, setChangingPassword] = useState(false);
  const [inviteCode, setInviteCode] = useState<string | null>(null);
  const [inviteCopied, setInviteCopied] = useState(false);
  const [deactivateOpen, setDeactivateOpen] = useState(false);
  const [deactivating, setDeactivating] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [accountRes, profileRes, inviteRes] = await Promise.all([
        fetch("/api/account"),
        fetch("/api/client/profile"),
        fetch("/api/account/invite"),
      ]);
      const accountData = await accountRes.json();
      if (!accountRes.ok) {
        setError(accountData.error ?? "Failed to load account.");
        setAccount(null);
        setProfileForm(null);
        return;
      }

      setAccount(accountData.account);

      const inviteData = await inviteRes.json();
      if (inviteRes.ok && inviteData.inviteCode) {
        setInviteCode(inviteData.inviteCode);
      }

      const profileData = await profileRes.json();
      if (profileRes.ok && profileData.profile) {
        const profileDto = profileData.profile as ClientProfileDto;
        setProfileForm(clientDtoToFormState(profileDto));
        setNotifications(notificationPreferencesFromProfile(profileDto.preferences));
        setTax({
          legalName: profileDto.preferences.legalName ?? "",
          taxId: profileDto.preferences.taxId ?? "",
          taxIdRequired: profileDto.preferences.taxIdRequired ?? false,
        });
      } else {
        setProfileForm({
          companyName: "",
          contactName: "",
          phone: "",
          billingLine1: "",
          billingCity: "",
          billingRegion: "",
          billingCountry: DEFAULT_COUNTRY,
          billingPostalCode: "",
        });
      }
    } catch {
      setError("Failed to load settings.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  function updateForm(patch: Partial<ClientFormState>) {
    setProfileForm((current) => (current ? { ...current, ...patch } : current));
  }

  async function handleSave(e: React.FormEvent) {
    e.preventDefault();
    if (!profileForm) return;

    setSaving(true);
    setError(null);
    setSuccess(null);

    try {
      const res = await fetch("/api/client/profile", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ...clientFormToPayload(profileForm, false),
          preferences: { notifications, ...tax },
        }),
      });
      const data = await res.json();

      if (!res.ok) {
        setError(data.error ?? "Failed to save settings.");
        return;
      }

      if (data.profile) {
        const profileDto = data.profile as ClientProfileDto;
        setProfileForm(clientDtoToFormState(profileDto));
        setNotifications(notificationPreferencesFromProfile(profileDto.preferences));
        setTax({
          legalName: profileDto.preferences.legalName ?? "",
          taxId: profileDto.preferences.taxId ?? "",
          taxIdRequired: profileDto.preferences.taxIdRequired ?? false,
        });
      }

      setSuccess("Settings saved.");
    } catch {
      setError("Failed to save settings.");
    } finally {
      setSaving(false);
    }
  }

  async function handlePasswordChange(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setSuccess(null);

    if (newPassword !== confirmPassword) {
      setError("New passwords do not match.");
      return;
    }

    setChangingPassword(true);
    try {
      const res = await fetch("/api/account/password", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ currentPassword, newPassword }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error ?? "Password update failed.");
      } else {
        setSuccess("Password updated successfully.");
        setCurrentPassword("");
        setNewPassword("");
        setConfirmPassword("");
      }
    } catch {
      setError("Password update failed.");
    } finally {
      setChangingPassword(false);
    }
  }

  async function handleDeactivateConfirm() {
    setDeactivating(true);
    setError(null);
    setSuccess(null);
    try {
      const res = await fetch("/api/account/deactivate", { method: "POST" });
      const data = (await res.json()) as { error?: string };
      if (!res.ok) {
        setError(data.error ?? "Could not deactivate account.");
        setDeactivating(false);
        return;
      }
      await signOut({ callbackUrl: "/login" });
    } catch {
      setError("Could not deactivate account.");
      setDeactivating(false);
    }
  }

  async function markAllNotificationsRead() {
    setError(null);
    try {
      const res = await fetch("/api/notifications", { method: "POST" });
      if (!res.ok) {
        const data = await res.json();
        setError(data.error ?? "Could not clear notifications.");
      } else {
        await load();
        setSuccess("All notifications marked as read.");
      }
    } catch {
      setError("Could not clear notifications.");
    }
  }

  if (loading) {
    return <p className="client-settings-status">Loading settings…</p>;
  }

  if (!account || !profileForm) {
    return (
      <p className="client-settings-status client-settings-status--error" role="alert">
        {error ?? "Account not available."}
      </p>
    );
  }

  return (
    <div className="client-settings-page">
      <header className="client-settings-header">
        <h1 className="client-settings-title">Account settings</h1>
        <p className="client-settings-subtitle">
          Manage your account, billing, and notifications. Your name, company,
          logo, and marketplace details live on the{" "}
          <Link href="/dashboard/client/profile">Profile</Link> page.
        </p>
      </header>

      {error ? (
        <p className="client-settings-banner client-settings-banner--error" role="alert">
          {error}
        </p>
      ) : null}
      {success ? (
        <p className="client-settings-banner" role="status">
          {success}
        </p>
      ) : null}

      {inviteCode ? (
        <section className="client-settings-card">
          <h2 className="client-settings-card-title">Your invite code</h2>
          <p className="client-settings-card-hint">
            Share this code or link so new clients and pilots can join Remote Air
            Service. They get 10% off membership. You earn 10% stacked discount
            per successful invite (up to 50% for one year).
          </p>
          <p className="client-settings-label font-mono text-lg tracking-wide">
            {inviteCode}
          </p>
          <p className="client-settings-card-hint mt-2 break-all">
            Link: {typeof window !== "undefined" ? window.location.origin : ""}
            /register?invite={inviteCode}
          </p>
          <button
            type="button"
            className="ras-btn-outline mt-3"
            onClick={() => {
              const origin =
                typeof window !== "undefined" ? window.location.origin : "";
              const link = `${origin}/register?invite=${inviteCode}`;
              void navigator.clipboard.writeText(link).then(() => {
                setInviteCopied(true);
                window.setTimeout(() => setInviteCopied(false), 2000);
              });
            }}
          >
            {inviteCopied ? "Copied" : "Copy invite link"}
          </button>
        </section>
      ) : null}

      <form className="client-settings-form" onSubmit={(e) => void handleSave(e)}>
        <section className="client-settings-card">
          <h2 className="client-settings-card-title">Billing &amp; invoicing</h2>
          <p className="client-settings-card-hint">
            Company or individual details used on your invoices and receipts.
            Leave company name blank if you work as an individual.
          </p>

          <label className="client-settings-field client-settings-field--full">
            <span className="client-settings-label">
              Company name{" "}
              <span className="client-settings-optional">(optional)</span>
            </span>
            <input
              className="client-settings-input"
              value={profileForm.companyName}
              onChange={(e) => updateForm({ companyName: e.target.value })}
            />
          </label>

          <label className="client-settings-field client-settings-field--full">
            <span className="client-settings-label">
              Legal name{" "}
              <span className="client-settings-optional">
                (optional — defaults to your contact name)
              </span>
            </span>
            <input
              className="client-settings-input"
              value={tax.legalName}
              onChange={(e) => setTax((t) => ({ ...t, legalName: e.target.value }))}
            />
          </label>

          <label className="client-settings-field client-settings-field--full">
            <span className="client-settings-label">
              Tax ID / VAT number{" "}
              <span className="client-settings-optional">(optional)</span>
            </span>
            <input
              className="client-settings-input"
              value={tax.taxId}
              maxLength={64}
              autoComplete="off"
              onChange={(e) => setTax((t) => ({ ...t, taxId: e.target.value }))}
            />
            <span className="client-settings-card-hint">
              For business clients: EIN, VAT, or GST number to print on invoices.
              Individuals can leave this blank. Do not enter a personal SSN.
            </span>
          </label>

          <label className="client-settings-field client-settings-field--full">
            <ClientSettingsToggle
              id="client-tax-id-required"
              checked={tax.taxIdRequired}
              onChange={(checked) =>
                setTax((t) => ({ ...t, taxIdRequired: checked }))
              }
            />
            <span className="client-settings-label">
              I am a business and require a tax ID on invoices
            </span>
          </label>

          <div className="client-settings-field-grid">
            <label className="client-settings-field client-settings-field--full">
              <span className="client-settings-label">Billing address</span>              <input
                className="client-settings-input"
                value={profileForm.billingLine1}
                onChange={(e) => updateForm({ billingLine1: e.target.value })}
              />
            </label>
            <label className="client-settings-field">
              <span className="client-settings-label">Country</span>
              <CountrySelect
                id="billingCountry"
                className="client-settings-input"
                value={profileForm.billingCountry || DEFAULT_COUNTRY}
                onChange={(billingCountry) =>
                  updateForm({ billingCountry, billingRegion: "" })
                }
              />
            </label>
            <label className="client-settings-field">
              <span className="client-settings-label">State / region</span>
              <RegionSelect
                id="billingRegion"
                className="client-settings-input"
                country={profileForm.billingCountry || DEFAULT_COUNTRY}
                value={profileForm.billingRegion}
                onChange={(billingRegion) => updateForm({ billingRegion })}
              />
            </label>
            <label className="client-settings-field">
              <span className="client-settings-label">City</span>
              <input
                className="client-settings-input"
                value={profileForm.billingCity}
                onChange={(e) => updateForm({ billingCity: e.target.value })}
              />
            </label>
            <label className="client-settings-field">
              <span className="client-settings-label">Postal code</span>
              <input
                className="client-settings-input"
                value={profileForm.billingPostalCode}
                onChange={(e) =>
                  updateForm({ billingPostalCode: e.target.value })
                }
              />
            </label>
          </div>
        </section>

        <section className="client-settings-card">
          <h2 className="client-settings-card-title">Notifications</h2>

          <ul className="client-settings-notifications">
            {CLIENT_NOTIFICATION_ROWS.map((row) => (
              <li key={row.key} className="client-settings-notification-row">
                <div>
                  <p className="client-settings-notification-title">{row.title}</p>
                  <p className="client-settings-notification-desc">
                    {row.description}
                  </p>
                </div>
                <ClientSettingsToggle
                  id={`notify-${row.key}`}
                  checked={notifications[row.key]}
                  onChange={(checked) =>
                    setNotifications((current) => ({
                      ...current,
                      [row.key]: checked,
                    }))
                  }
                />
              </li>
            ))}
          </ul>

          <div className="client-settings-inbox-meta">
            <p>
              In-app notifications are enabled. Email delivery uses SMTP in a later
              phase; alerts also appear in your dashboard bell.
            </p>
            <p>
              <strong>{account.unreadNotifications}</strong> unread notification
              {account.unreadNotifications === 1 ? "" : "s"}
            </p>
            {account.unreadNotifications > 0 ? (
              <button
                type="button"
                className="client-settings-secondary-btn"
                onClick={() => void markAllNotificationsRead()}
              >
                Mark all as read
              </button>
            ) : null}
          </div>
        </section>

        <section className="client-settings-card">
          <h2 className="client-settings-card-title">Disputes</h2>
          <p className="client-settings-card-hint">
            View and manage booking disputes. Opening a new dispute requires an
            active booking.
          </p>
          <Link href="/dashboard/client/disputes" className="client-settings-text-link">
            Go to disputes →
          </Link>
        </section>

        <div className="client-settings-save-row">
          <button
            type="submit"
            className="client-settings-save-btn"
            disabled={saving}
          >
            {saving ? "Saving…" : "Save changes"}
          </button>
        </div>
      </form>

      <section className="client-settings-card">
        <h2 className="client-settings-card-title">Account</h2>
        <dl className="client-settings-account-grid">
          <div>
            <dt>Role</dt>
            <dd>{ROLE_LABEL}</dd>
          </div>
          <div>
            <dt>Status</dt>
            <dd className="capitalize">{account.status}</dd>
          </div>
          <div>
            <dt>Member since</dt>
            <dd>{new Date(account.createdAt).toLocaleDateString()}</dd>
          </div>
          <div>
            <dt>Email</dt>
            <dd>{account.email}</dd>
          </div>
        </dl>
      </section>

      <section className="client-settings-card">
        <h2 className="client-settings-card-title">Change password</h2>
        <form
          className="client-settings-password-form"
          onSubmit={(e) => void handlePasswordChange(e)}
        >
          <PasswordField
            id="client-current-password"
            label="Current password"
            autoComplete="current-password"
            required
            value={currentPassword}
            onChange={setCurrentPassword}
            className="client-settings-field client-settings-field--full"
            labelClassName="client-settings-label"
            inputClassName="client-settings-input"
          />
          <div className="client-settings-field-grid">
            <PasswordField
              id="client-new-password"
              label="New password"
              autoComplete="new-password"
              required
              minLength={10}
              value={newPassword}
              onChange={setNewPassword}
              className="client-settings-field"
              labelClassName="client-settings-label"
              inputClassName="client-settings-input"
            />
            <PasswordField
              id="client-confirm-password"
              label="Confirm new password"
              autoComplete="new-password"
              required
              minLength={10}
              value={confirmPassword}
              onChange={setConfirmPassword}
              className="client-settings-field"
              labelClassName="client-settings-label"
              inputClassName="client-settings-input"
            />
          </div>
          <button
            type="submit"
            className="client-settings-secondary-btn"
            disabled={changingPassword}
          >
            {changingPassword ? "Updating…" : "Update password"}
          </button>
        </form>
      </section>

      <section className="client-settings-card">
        <AccountTwoFactorPanel title="Authenticator app (2FA)" />
      </section>

      <section className="client-settings-card">
        <h2 className="client-settings-card-title">Delete account</h2>
        <p className="client-settings-card-hint">
          Deactivation hides your account. You can sign in again within{" "}
          {account.accountReactivationDays} days to restore it. After that the
          account is permanently deleted.
        </p>
        <button
          type="button"
          className="client-settings-secondary-btn"
          onClick={() => setDeactivateOpen(true)}
        >
          Deactivate account
        </button>
      </section>

      <PilotDeactivateModal
        open={deactivateOpen}
        submitting={deactivating}
        graceDays={account.accountReactivationDays}
        accountLabel="client"
        onCancel={() => setDeactivateOpen(false)}
        onConfirm={() => void handleDeactivateConfirm()}
      />
    </div>
  );
}

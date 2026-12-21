"use client";

import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import { signOut } from "next-auth/react";
import { AccountTwoFactorPanel } from "@/components/account/AccountTwoFactorPanel";
import { PilotDeactivateModal } from "./PilotDeactivateModal";
import { PilotSettingsCheckbox } from "./PilotSettingsCheckbox";
import { CountrySelect } from "@/components/ui/CountrySelect";
import { PasswordField } from "@/components/ui/PasswordField";
import { RegionSelect } from "@/components/ui/RegionSelect";
import type { AccountDto } from "@/types/account";
import type { PilotProfileDto } from "@/types/pilot";
import { DEFAULT_COUNTRY } from "@/lib/geo/countries";
import { PILOT_NOTIFICATION_DEFAULTS } from "@/lib/pilot/profile-extras";

const ROLE_LABELS: Record<string, string> = {
  client: "Client",
  pilot: "Pilot",
  moderator: "Moderator",
  admin: "Admin",
  super_admin: "Super Admin",
};

const NAV_ITEMS = [
  { id: "personal", label: "Personal Info", icon: "user" },
  { id: "notifications", label: "Notifications", icon: "bell" },
  { id: "payment", label: "Payment Info", icon: "card" },
  { id: "security", label: "Security", icon: "shield" },
  { id: "danger", label: "Danger Zone", icon: "alert" },
] as const;

type NavId = (typeof NAV_ITEMS)[number]["id"];

function NavIcon({ type }: { type: string }) {
  if (type === "bell") {
    return (
      <svg width="16" height="16" viewBox="0 0 16 16" fill="none" aria-hidden>
        <path d="M8 2.5a3.5 3.5 0 00-3.5 3.5v2.1L3.5 10v1h9v-1l-1-2.1V6A3.5 3.5 0 008 2.5zM6.5 12.5a1.5 1.5 0 003 0" stroke="currentColor" strokeWidth="1.25" strokeLinecap="round" />
      </svg>
    );
  }
  if (type === "card") {
    return (
      <svg width="16" height="16" viewBox="0 0 16 16" fill="none" aria-hidden>
        <rect x="2" y="4" width="12" height="8" rx="1.25" stroke="currentColor" strokeWidth="1.25" />
        <path d="M2 7h12" stroke="currentColor" strokeWidth="1.25" />
      </svg>
    );
  }
  if (type === "shield") {
    return (
      <svg width="16" height="16" viewBox="0 0 16 16" fill="none" aria-hidden>
        <path d="M8 2.5L12.5 4.5V8c0 2.4-1.8 4.6-4.5 5.5C5.3 12.6 3.5 10.4 3.5 8V4.5L8 2.5z" stroke="currentColor" strokeWidth="1.25" />
      </svg>
    );
  }
  if (type === "alert") {
    return (
      <svg width="16" height="16" viewBox="0 0 16 16" fill="none" aria-hidden>
        <path d="M8 3.5l5 8.5H3L8 3.5z" stroke="currentColor" strokeWidth="1.25" strokeLinejoin="round" />
        <path d="M8 7v2.5M8 11h.01" stroke="currentColor" strokeWidth="1.25" strokeLinecap="round" />
      </svg>
    );
  }
  return (
    <svg width="16" height="16" viewBox="0 0 16 16" fill="none" aria-hidden>
      <circle cx="8" cy="5.5" r="2.25" stroke="currentColor" strokeWidth="1.25" />
      <path d="M4 13.5c0-2.2 1.8-4 4-4s4 1.8 4 4" stroke="currentColor" strokeWidth="1.25" strokeLinecap="round" />
    </svg>
  );
}

export function PilotAccountSettings() {
  const [account, setAccount] = useState<AccountDto | null>(null);
  const [pilotProfile, setPilotProfile] = useState<PilotProfileDto | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);
  const [activeNav, setActiveNav] = useState<NavId>("personal");
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [changingPassword, setChangingPassword] = useState(false);
  const [savingPublic, setSavingPublic] = useState(false);
  const [savingPersonal, setSavingPersonal] = useState(false);
  const [savingNotify, setSavingNotify] = useState(false);
  const [deactivateOpen, setDeactivateOpen] = useState(false);
  const [deactivating, setDeactivating] = useState(false);
  const [displayName, setDisplayName] = useState("");
  const [locationCity, setLocationCity] = useState("");
  const [locationRegion, setLocationRegion] = useState("");
  const [locationCountry, setLocationCountry] = useState("");

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [accountRes, profileRes] = await Promise.all([
        fetch("/api/account"),
        fetch("/api/pilot/profile"),
      ]);
      const accountData = await accountRes.json();
      if (!accountRes.ok) {
        setError(accountData.error ?? "Failed to load account.");
        setAccount(null);
      } else {
        setAccount(accountData.account);
      }

      const profileData = await profileRes.json();
      if (profileRes.ok && profileData.profile) {
        const profile = profileData.profile as PilotProfileDto;
        setPilotProfile(profile);
        setDisplayName(profile.displayName ?? "");
        setLocationCity(profile.locationCity ?? "");
        setLocationRegion(profile.locationRegion ?? "");
        setLocationCountry(profile.locationCountry ?? "");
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

  function scrollToSection(id: NavId) {
    setActiveNav(id);
    document.getElementById(`pilot-settings-${id}`)?.scrollIntoView({
      behavior: "smooth",
      block: "start",
    });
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

  async function togglePublicProfile(next: boolean) {
    if (!pilotProfile) return;
    const previous = pilotProfile;
    setPilotProfile({ ...pilotProfile, isPublic: next });
    setSavingPublic(true);
    setError(null);
    setSuccess(null);
    try {
      const res = await fetch("/api/pilot/profile", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ isPublic: next }),
      });
      const data = await res.json();
      if (!res.ok) {
        setPilotProfile(previous);
        setError(data.error ?? "Could not update profile visibility.");
      } else {
        setPilotProfile(data.profile);
        setSuccess(
          next
            ? "Your profile is visible on the public pilot directory."
            : "Your profile is hidden from the public directory.",
        );
      }
    } catch {
      setPilotProfile(previous);
      setError("Could not update profile visibility.");
    } finally {
      setSavingPublic(false);
    }
  }

  async function handleSavePersonal(e: React.FormEvent) {
    e.preventDefault();
    if (!pilotProfile) return;
    const name = displayName.trim();
    if (name.length < 2) {
      setError("Full name needs at least 2 characters.");
      return;
    }
    setSavingPersonal(true);
    setError(null);
    setSuccess(null);
    try {
      const res = await fetch("/api/pilot/profile", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          displayName: name,
          locationCity: locationCity.trim() || null,
          locationRegion: locationRegion.trim() || null,
          locationCountry: locationCountry.trim() || null,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error ?? "Could not save personal information.");
      } else {
        const profile = data.profile as PilotProfileDto;
        setPilotProfile(profile);
        setDisplayName(profile.displayName ?? "");
        setLocationCity(profile.locationCity ?? "");
        setLocationRegion(profile.locationRegion ?? "");
        setLocationCountry(profile.locationCountry ?? "");
        setSuccess("Personal information saved.");
      }
    } catch {
      setError("Could not save personal information.");
    } finally {
      setSavingPersonal(false);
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

  async function handleDeactivateConfirm() {
    setDeactivating(true);
    setError(null);
    setSuccess(null);
    try {
      const res = await fetch("/api/account/deactivate", { method: "POST" });
      const data = await res.json();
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

  async function saveNotificationPreferences(
    next: typeof PILOT_NOTIFICATION_DEFAULTS,
  ) {
    if (!pilotProfile) return;
    setSavingNotify(true);
    setError(null);
    setSuccess(null);
    try {
      const res = await fetch("/api/pilot/profile", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          extras: {
            ...pilotProfile.extras,
            notifications: next,
          },
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error ?? "Could not save notification preferences.");
      } else {
        setPilotProfile(data.profile);
        setSuccess("Notification preferences saved.");
      }
    } catch {
      setError("Could not save notification preferences.");
    } finally {
      setSavingNotify(false);
    }
  }

  if (loading) {
    return <p className="pilot-settings-loading">Loading settings…</p>;
  }

  if (!account) {
    return (
      <p className="pilot-settings-banner pilot-settings-banner--error" role="alert">
        {error ?? "Account not available."}
      </p>
    );
  }

  return (
    <div className="pilot-settings-page">
      <header className="pilot-settings-header pilot-settings-bracket-card">
        <p className="pilot-settings-eyebrow">ACCOUNT / SETTINGS</p>
        <h1 className="pilot-settings-title">General Profile Settings</h1>
      </header>

      {error ? (
        <p className="pilot-settings-banner pilot-settings-banner--error" role="alert">
          {error}
        </p>
      ) : null}
      {success ? (
        <p className="pilot-settings-banner" role="status">
          {success}
        </p>
      ) : null}

      <div className="pilot-settings-layout">
        <nav className="pilot-settings-nav" aria-label="Settings sections">
          {NAV_ITEMS.map((item) => (
            <button
              key={item.id}
              type="button"
              className={`pilot-settings-nav-item${
                activeNav === item.id ? " pilot-settings-nav-item--active" : ""
              }`}
              onClick={() => scrollToSection(item.id)}
            >
              <span className="pilot-settings-nav-icon">
                <NavIcon type={item.icon} />
              </span>
              {item.label}
            </button>
          ))}
        </nav>

        <div className="pilot-settings-content">
          <section id="pilot-settings-personal" className="pilot-settings-card">
            <h2 className="pilot-settings-card-title">PERSONAL INFORMATION</h2>
            {pilotProfile ? (
              <form
                className="pilot-settings-personal-form"
                onSubmit={(e) => void handleSavePersonal(e)}
              >
                <div className="pilot-settings-field-grid">
                  <label className="pilot-settings-field" htmlFor="pilot-display-name">
                    <span className="pilot-settings-label">Full Name</span>
                    <input
                      id="pilot-display-name"
                      name="displayName"
                      type="text"
                      className="pilot-settings-input"
                      value={displayName}
                      onChange={(e) => setDisplayName(e.target.value)}
                      autoComplete="name"
                      required
                      minLength={2}
                      disabled={savingPersonal}
                    />
                  </label>
                  <div className="pilot-settings-field">
                    <span className="pilot-settings-label">Email</span>
                    <p className="pilot-settings-locked">{account.email}</p>
                  </div>
                  <div className="pilot-settings-field">
                    <span className="pilot-settings-label">Role</span>
                    <p className="pilot-settings-locked">
                      {ROLE_LABELS[account.role] ?? account.role}
                    </p>
                  </div>
                  <div className="pilot-settings-field">
                    <span className="pilot-settings-label">Account Status</span>
                    <p className="pilot-settings-locked">{account.status}</p>
                  </div>
                  <div className="pilot-settings-field">
                    <span className="pilot-settings-label">Member Since</span>
                    <p className="pilot-settings-locked">
                      {new Date(account.createdAt).toLocaleDateString()}
                    </p>
                  </div>
                  <label className="pilot-settings-field" htmlFor="pilot-country">
                    <span className="pilot-settings-label">Country</span>
                    <CountrySelect
                      id="pilot-country"
                      className="pilot-settings-input"
                      value={locationCountry || DEFAULT_COUNTRY}
                      onChange={(next) => {
                        setLocationCountry(next);
                        setLocationRegion("");
                      }}
                      disabled={savingPersonal}
                    />
                  </label>
                  <label className="pilot-settings-field" htmlFor="pilot-region">
                    <span className="pilot-settings-label">State / Region</span>
                    <RegionSelect
                      id="pilot-region"
                      className="pilot-settings-input"
                      country={locationCountry || DEFAULT_COUNTRY}
                      value={locationRegion}
                      onChange={setLocationRegion}
                      disabled={savingPersonal}
                    />
                  </label>
                  <label className="pilot-settings-field" htmlFor="pilot-city">
                    <span className="pilot-settings-label">City</span>
                    <input
                      id="pilot-city"
                      name="locationCity"
                      type="text"
                      className="pilot-settings-input"
                      value={locationCity}
                      onChange={(e) => setLocationCity(e.target.value)}
                      autoComplete="address-level2"
                      disabled={savingPersonal}
                    />
                  </label>
                </div>

                <div className="pilot-settings-subsection">
                  <PilotSettingsCheckbox
                    id="pilot-public-profile"
                    checked={pilotProfile.isPublic}
                    disabled={savingPublic || pilotProfile.status !== "approved"}
                    label={
                      pilotProfile.status !== "approved"
                        ? "Show my profile publicly (available after admin approval)"
                        : "Show my profile publicly on /pilots"
                    }
                    onChange={(checked) => void togglePublicProfile(checked)}
                  />
                </div>

                <button
                  type="submit"
                  className="ras-btn-primary"
                  disabled={savingPersonal}
                >
                  {savingPersonal ? "Saving…" : "Save personal information"}
                </button>
                <p className="pilot-settings-hint">
                  Name, city, state, and country can be edited here. Email, role,
                  and account status stay locked. Bio, rates, services, and
                  equipment stay on the{" "}
                  <Link href="/dashboard/pilot/profile">Profile</Link> page.
                </p>
              </form>
            ) : (
              <>
                <div className="pilot-settings-field-grid">
                  <label className="pilot-settings-field">
                    <span className="pilot-settings-label">Email</span>
                    <input
                      className="pilot-settings-input pilot-settings-input--readonly"
                      value={account.email}
                      readOnly
                      aria-readonly="true"
                    />
                  </label>
                  <label className="pilot-settings-field">
                    <span className="pilot-settings-label">Role</span>
                    <input
                      className="pilot-settings-input pilot-settings-input--readonly"
                      value={ROLE_LABELS[account.role] ?? account.role}
                      readOnly
                      aria-readonly="true"
                    />
                  </label>
                </div>
                <p className="pilot-settings-hint">
                  Complete onboarding on the{" "}
                  <Link href="/dashboard/pilot/profile">Profile</Link> page
                  first.
                </p>
              </>
            )}
          </section>

          <section id="pilot-settings-notifications" className="pilot-settings-card">
            <h2 className="pilot-settings-card-title">NOTIFICATION PREFERENCES</h2>
            <p className="pilot-settings-card-copy">
              Choose which in-app alerts you want. Email delivery uses SMTP in a later
              phase; alerts appear in your dashboard bell.
            </p>
            {pilotProfile ? (
              <div className="pilot-settings-subsection">
                {(
                  [
                    ["jobAlerts", "New jobs and marketplace alerts"],
                    ["messages", "Messages from clients"],
                    ["contracts", "Contract and delivery updates"],
                    ["membership", "Membership and grade reminders"],
                  ] as const
                ).map(([key, label]) => (
                  <PilotSettingsCheckbox
                    key={key}
                    id={`pilot-notify-${key}`}
                    checked={
                      (pilotProfile.extras.notifications ?? PILOT_NOTIFICATION_DEFAULTS)[
                        key
                      ]
                    }
                    disabled={savingNotify}
                    label={label}
                    onChange={(checked) => {
                      const current =
                        pilotProfile.extras.notifications ?? PILOT_NOTIFICATION_DEFAULTS;
                      void saveNotificationPreferences({
                        ...current,
                        [key]: checked,
                      });
                    }}
                  />
                ))}
              </div>
            ) : (
              <p className="pilot-settings-hint">Complete your profile to manage alerts.</p>
            )}
            <p className="pilot-settings-stat">
              <span className="pilot-settings-stat-value">{account.unreadNotifications}</span>{" "}
              unread notification{account.unreadNotifications === 1 ? "" : "s"}
            </p>
            {account.unreadNotifications > 0 ? (
              <button
                type="button"
                className="pilot-settings-btn-outline"
                onClick={() => void markAllNotificationsRead()}
              >
                Mark all as read
              </button>
            ) : null}
            <p className="pilot-settings-hint">
              Email SMTP is later. These toggles are stored on your account now.
            </p>
          </section>

          <section id="pilot-settings-payment" className="pilot-settings-card">
            <h2 className="pilot-settings-card-title">PAYMENT INFO</h2>
            <p className="pilot-settings-card-copy">
              Mission payouts and membership billing use separate flows from uniform shop
              orders. Tax and identity details are collected by Stripe Connect during
              payout setup (not stored here). Payout status: not connected yet.
            </p>
            <div className="pilot-settings-link-row">
              <Link href="/dashboard/pilot/payouts" className="pilot-settings-link-card">
                Payout setup
              </Link>
              <Link href="/dashboard/pilot/payments" className="pilot-settings-link-card">
                View earnings &amp; payouts
              </Link>
              <Link
                href="/dashboard/pilot/subscription"
                className="pilot-settings-link-card"
              >
                Manage membership billing
              </Link>
            </div>
          </section>

          <section id="pilot-settings-security" className="pilot-settings-card">
            <h2 className="pilot-settings-card-title">SECURITY</h2>
            <form
              onSubmit={(e) => void handlePasswordChange(e)}
              className="pilot-settings-password-form"
            >
              <PasswordField
                id="current-password"
                label="Current Password"
                autoComplete="current-password"
                required
                value={currentPassword}
                onChange={setCurrentPassword}
                className="pilot-settings-field pilot-settings-field--full"
                labelClassName="pilot-settings-label"
                inputClassName="pilot-settings-input"
              />
              <div className="pilot-settings-field-grid">
                <PasswordField
                  id="new-password"
                  label="New Password"
                  autoComplete="new-password"
                  required
                  minLength={10}
                  value={newPassword}
                  onChange={setNewPassword}
                  className="pilot-settings-field"
                  labelClassName="pilot-settings-label"
                  inputClassName="pilot-settings-input"
                />
                <PasswordField
                  id="confirm-password"
                  label="Confirm New Password"
                  autoComplete="new-password"
                  required
                  minLength={10}
                  value={confirmPassword}
                  onChange={setConfirmPassword}
                  className="pilot-settings-field"
                  labelClassName="pilot-settings-label"
                  inputClassName="pilot-settings-input"
                />
              </div>
              <button
                type="submit"
                className="pilot-settings-btn-primary"
                disabled={changingPassword}
              >
                {changingPassword ? "Updating…" : "Update password"}
              </button>
            </form>
            <div className="mt-6">
              <AccountTwoFactorPanel title="Authenticator app (2FA)" />
            </div>
          </section>

          <section
            id="pilot-settings-danger"
            className="pilot-settings-card pilot-settings-card--danger"
          >
            <h2 className="pilot-settings-card-title pilot-settings-card-title--danger">
              DANGER ZONE
            </h2>
            <div className="pilot-settings-danger-row">
              <div>
                <p className="pilot-settings-danger-title">Delete account</p>
                <p className="pilot-settings-danger-copy">
                  Account deletion removes the profile from client visibility. You can
                  reactivate within the grace window and retain your grade. After that the
                  account is permanently removed.
                </p>
              </div>
              <button
                type="button"
                className="pilot-settings-btn-danger-outline"
                onClick={() => setDeactivateOpen(true)}
              >
                Deactivate Account
              </button>
            </div>
          </section>
        </div>
      </div>

      <PilotDeactivateModal
        open={deactivateOpen}
        submitting={deactivating}
        graceDays={account?.accountReactivationDays ?? 30}
        accountLabel="pilot"
        onCancel={() => setDeactivateOpen(false)}
        onConfirm={handleDeactivateConfirm}
      />
    </div>
  );
}

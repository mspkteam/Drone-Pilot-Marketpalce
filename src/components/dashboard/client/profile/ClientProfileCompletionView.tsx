"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useMemo, useRef, useState } from "react";
import { AvatarFrameEditor } from "@/components/dashboard/shared/profile/AvatarFrameEditor";
import { ProfileStrengthPanel } from "@/components/dashboard/shared/profile/ProfileStrengthPanel";
import {
  clientDtoToFormState,
  clientFormToPayload,
  emptyClientFormState,
  type ClientFormState,
} from "@/components/client/ClientProfileFormFields";
import { CountrySelect } from "@/components/ui/CountrySelect";
import { RegionSelect } from "@/components/ui/RegionSelect";
import { CLIENT_BUDGET_RANGES } from "@/lib/client/budget-ranges";
import { CLIENT_PROFILE_PROJECT_CHIPS } from "@/lib/client/client-profile-project-chips";
import { computeClientProfileStrength } from "@/lib/client/client-profile-strength";
import { normalizePreferredContact } from "@/lib/client/preferences";
import { getClientProfileStatusLabel } from "@/lib/client/status";
import { DEFAULT_COUNTRY } from "@/lib/geo/countries";
import {
  resolveOperatingRegionCode,
  suggestOperatingRegionCode,
} from "@/lib/geo/regions";
import type { ClientProfileDto } from "@/types/client";

type ClientProfileCompletionViewProps = {
  profile: ClientProfileDto | null;
  accountEmail?: string;
  operatingRegions?: Array<{ code: string; name: string }>;
};

type ClientUiExtras = {
  roleTitle: string;
  primaryEmail: string;
  preferredContact: "Email" | "Phone" | "Text";
  typicalProjectArea: string;
  serviceRegionCode: string;
  defaultBudgetRange: string;
  approvalContact: string;
  billingEmail: string;
  paymentConnected: boolean;
  projectTypes: string[];
  logoPreview: string | null;
};

const PREFERRED_CONTACTS = ["Email", "Phone", "Text"] as const;

function resolveServiceRegionCode(
  typicalProjectArea: string,
  regions: Array<{ code: string; name: string }>,
  country?: string | null,
): string {
  const codes = regions.map((r) => r.code);
  const raw = typicalProjectArea.trim();
  if (raw) {
    const byCode = regions.find((r) => r.code === raw.toLowerCase());
    if (byCode) return byCode.code;
    const byName = regions.find(
      (r) => r.name.toLowerCase() === raw.toLowerCase(),
    );
    if (byName) return byName.code;
  }
  return resolveOperatingRegionCode("", country, codes);
}

function buildClientExtras(
  profile: ClientProfileDto | null,
  accountEmail: string | undefined,
  operatingRegions: Array<{ code: string; name: string }>,
): ClientUiExtras {
  const form = profile ? clientDtoToFormState(profile) : emptyClientFormState;
  const prefs = profile?.preferences;
  const typicalProjectArea = prefs?.typicalProjectArea ?? "";
  const serviceRegionCode = resolveServiceRegionCode(
    typicalProjectArea,
    operatingRegions,
    form.billingCountry || DEFAULT_COUNTRY,
  );
  const selectedRegion = operatingRegions.find(
    (r) => r.code === serviceRegionCode,
  );
  return {
    roleTitle: prefs?.roleTitle ?? "",
    primaryEmail: accountEmail ?? "",
    preferredContact: normalizePreferredContact(prefs?.preferredContact),
    typicalProjectArea: selectedRegion?.name || typicalProjectArea,
    serviceRegionCode,
    defaultBudgetRange: prefs?.defaultBudgetRange ?? "",
    approvalContact: prefs?.approvalContact || form.contactName,
    billingEmail: prefs?.billingEmail || accountEmail || "",
    paymentConnected: false,
    projectTypes: prefs?.projectTypes?.length
      ? [...prefs.projectTypes]
      : [],
    logoPreview: prefs?.logoPath ?? null,
  };
}

function CameraIcon() {
  return (
    <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" aria-hidden>
      <path d="M4 8h3l1.5-2h7L17 8h3a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2v-8a2 2 0 0 1 2-2z" />
      <circle cx="12" cy="13" r="3.25" />
    </svg>
  );
}

export function ClientProfileCompletionView({
  profile,
  accountEmail,
  operatingRegions = [],
}: ClientProfileCompletionViewProps) {
  const router = useRouter();
  const logoInputRef = useRef<HTMLInputElement>(null);
  const objectUrlRef = useRef<string | null>(null);

  const [savedProfile, setSavedProfile] = useState<ClientProfileDto | null>(
    profile,
  );
  const [form, setForm] = useState<ClientFormState>(() => {
    const next = profile ? clientDtoToFormState(profile) : emptyClientFormState;
    return {
      ...next,
      billingCountry: next.billingCountry || DEFAULT_COUNTRY,
    };
  });
  const [extras, setExtras] = useState<ClientUiExtras>(() =>
    buildClientExtras(profile, accountEmail, operatingRegions),
  );
  const [editorSrc, setEditorSrc] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    return () => {
      if (objectUrlRef.current) URL.revokeObjectURL(objectUrlRef.current);
    };
  }, []);

  function releaseObjectUrl() {
    if (objectUrlRef.current) {
      URL.revokeObjectURL(objectUrlRef.current);
      objectUrlRef.current = null;
    }
  }

  function openFilePicker() {
    logoInputRef.current?.click();
  }

  function handleFileSelected(file: File) {
    releaseObjectUrl();
    const url = URL.createObjectURL(file);
    objectUrlRef.current = url;
    setEditorSrc(url);
  }

  function handleAvatarClick() {
    if (extras.logoPreview) {
      setEditorSrc(extras.logoPreview);
    } else {
      openFilePicker();
    }
  }

  async function handleEditorSave(dataUrl: string) {
    setEditorSrc(null);
    releaseObjectUrl();
    setError(null);
    setLoading(true);
    const { uploadUserImage } = await import("@/lib/storage/upload-browser");
    const result = await uploadUserImage({
      kind: "logo",
      dataUrl,
      name: "company-logo.jpg",
    });
    setLoading(false);
    if (!result.ok) {
      setError(result.error);
      return;
    }
    patchExtras({ logoPreview: result.url });
  }

  function handleEditorCancel() {
    setEditorSrc(null);
    releaseObjectUrl();
  }

  function handleRemoveLogo() {
    releaseObjectUrl();
    patchExtras({ logoPreview: null });
    if (logoInputRef.current) logoInputRef.current.value = "";
  }

  const canEdit = !savedProfile || savedProfile.status !== "suspended";
  const needsOnboarding = !savedProfile?.onboardingCompletedAt;
  const [isEditing, setIsEditing] = useState(needsOnboarding);
  const fieldsLocked = !canEdit || (!needsOnboarding && !isEditing);

  const strength = useMemo(
    () => computeClientProfileStrength(form, extras),
    [form, extras],
  );

  function patchForm(patch: Partial<ClientFormState>) {
    setForm((f) => ({ ...f, ...patch }));
  }

  function patchExtras(patch: Partial<ClientUiExtras>) {
    setExtras((e) => ({ ...e, ...patch }));
  }

  function toggleProjectType(chip: string) {
    setExtras((e) => {
      const selected = e.projectTypes.includes(chip);
      return {
        ...e,
        projectTypes: selected
          ? e.projectTypes.filter((c) => c !== chip)
          : [...e.projectTypes, chip],
      };
    });
  }

  async function handleSave(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setSuccess(null);
    setLoading(true);

    const selectedRegion = operatingRegions.find(
      (r) => r.code === extras.serviceRegionCode,
    );
    const mergedForm: ClientFormState = {
      ...form,
      billingCountry: form.billingCountry || DEFAULT_COUNTRY,
    };

    const payload = {
      ...clientFormToPayload(mergedForm, needsOnboarding),
      preferences: {
        roleTitle: extras.roleTitle,
        preferredContact: extras.preferredContact,
        typicalProjectArea: selectedRegion?.name ?? extras.typicalProjectArea,
        defaultBudgetRange: extras.defaultBudgetRange,
        approvalContact: extras.approvalContact,
        billingEmail: extras.billingEmail,
        projectTypes: extras.projectTypes,
        logoPath: extras.logoPreview,
      },
    };
    const method = savedProfile ? "PATCH" : "POST";
    const res = await fetch("/api/client/profile", {
      method,
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });
    const data = (await res.json()) as {
      error?: string;
      profile?: ClientProfileDto;
    };
    setLoading(false);

    if (!res.ok) {
      setError(data.error ?? "Failed to save profile.");
      return;
    }

    if (data.profile) {
      setSavedProfile(data.profile);
      const nextForm = clientDtoToFormState(data.profile);
      setForm({
        ...nextForm,
        billingCountry: nextForm.billingCountry || DEFAULT_COUNTRY,
      });
      setExtras(buildClientExtras(data.profile, accountEmail, operatingRegions));
    } else {
      setForm(mergedForm);
    }
    setSuccess(
      needsOnboarding
        ? "Client profile saved. You can post projects after setup is complete."
        : "Profile saved successfully.",
    );
    router.refresh();
  }

  return (
    <form className="profile-onboarding-page" onSubmit={(e) => void handleSave(e)}>
      {savedProfile ? (
        <p className="text-sm text-ras-muted">
          Status:{" "}
          <span className="font-semibold text-gold">
            {getClientProfileStatusLabel(savedProfile.status)}
          </span>
        </p>
      ) : null}

      {error ? (
        <p className="profile-onboarding-banner profile-onboarding-banner--error" role="alert">
          {error}
        </p>
      ) : null}
      {success ? (
        <p className="profile-onboarding-banner" role="status">
          {success}
        </p>
      ) : null}

      <div className="profile-onboarding-layout">
        <div className="profile-onboarding-main">
          <section className="profile-onboarding-section">
            <h2 className="profile-onboarding-section-title">CLIENT IDENTITY</h2>
            <div className="profile-onboarding-identity-grid">
              <div className="profile-onboarding-avatar-cell">
                <button
                  type="button"
                  className="profile-onboarding-avatar-btn"
                  onClick={handleAvatarClick}
                  disabled={fieldsLocked || loading}
                  aria-label={extras.logoPreview ? "Adjust logo" : "Upload logo"}
                >
                  {extras.logoPreview ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img src={extras.logoPreview} alt="" />
                  ) : (
                    <>
                      <CameraIcon />
                      <span className="profile-onboarding-avatar-label">UPLOAD</span>
                    </>
                  )}
                </button>
                {extras.logoPreview ? (
                  <div className="profile-onboarding-avatar-actions">
                    <button
                      type="button"
                      className="profile-onboarding-avatar-action"
                      onClick={openFilePicker}
                      disabled={fieldsLocked || loading}
                    >
                      Change
                    </button>
                    <button
                      type="button"
                      className="profile-onboarding-avatar-action profile-onboarding-avatar-action--danger"
                      onClick={handleRemoveLogo}
                      disabled={fieldsLocked || loading}
                    >
                      Remove
                    </button>
                  </div>
                ) : null}
              </div>
              <input
                ref={logoInputRef}
                type="file"
                accept="image/*"
                className="profile-onboarding-hidden-input"
                onChange={(e) => {
                  const file = e.target.files?.[0];
                  if (file) handleFileSelected(file);
                  e.target.value = "";
                }}
              />

              <div className="profile-onboarding-fields profile-onboarding-fields--2">
                <div className="profile-onboarding-field">
                  <label className="profile-onboarding-label" htmlFor="contactName">
                    DISPLAY NAME
                  </label>
                  <input
                    id="contactName"
                    className="profile-onboarding-input"
                    value={form.contactName}
                    onChange={(e) => patchForm({ contactName: e.target.value })}
                    disabled={fieldsLocked || loading}
                    required
                  />
                </div>
                <div className="profile-onboarding-field">
                  <label className="profile-onboarding-label" htmlFor="companyName">
                    COMPANY / ORGANIZATION
                  </label>
                  <input
                    id="companyName"
                    className="profile-onboarding-input"
                    value={form.companyName}
                    onChange={(e) => patchForm({ companyName: e.target.value })}
                    disabled={fieldsLocked || loading}
                  />
                </div>
                <div className="profile-onboarding-field">
                  <label className="profile-onboarding-label" htmlFor="roleTitle">
                    ROLE / TITLE
                  </label>
                  <input
                    id="roleTitle"
                    className="profile-onboarding-input"
                    value={extras.roleTitle}
                    onChange={(e) => patchExtras({ roleTitle: e.target.value })}
                    disabled={fieldsLocked || loading}
                    placeholder="Operations Manager"
                  />
                </div>
                <div className="profile-onboarding-field">
                  <label className="profile-onboarding-label" htmlFor="billingCountry">
                    COUNTRY
                  </label>
                  <CountrySelect
                    id="billingCountry"
                    className="profile-onboarding-select"
                    value={form.billingCountry}
                    onChange={(billingCountry) => {
                      const suggested = suggestOperatingRegionCode(
                        billingCountry,
                        operatingRegions.map((region) => region.code),
                      );
                      const region = operatingRegions.find(
                        (r) => r.code === suggested,
                      );
                      patchForm({ billingCountry, billingRegion: "" });
                      patchExtras({
                        serviceRegionCode: suggested,
                        typicalProjectArea: region?.name ?? "",
                      });
                    }}
                    disabled={fieldsLocked || loading}
                  />
                </div>
                <div className="profile-onboarding-field">
                  <label className="profile-onboarding-label" htmlFor="billingRegion">
                    STATE / PROVINCE
                  </label>
                  <RegionSelect
                    id="billingRegion"
                    className="profile-onboarding-select"
                    country={form.billingCountry}
                    value={form.billingRegion}
                    onChange={(billingRegion) => patchForm({ billingRegion })}
                    disabled={fieldsLocked || loading}
                  />
                </div>
                <div className="profile-onboarding-field">
                  <label className="profile-onboarding-label" htmlFor="billingCity">
                    CITY
                  </label>
                  <input
                    id="billingCity"
                    className="profile-onboarding-input"
                    value={form.billingCity}
                    onChange={(e) => patchForm({ billingCity: e.target.value })}
                    disabled={fieldsLocked || loading}
                    placeholder="Dallas"
                    autoComplete="address-level2"
                  />
                </div>
                <div className="profile-onboarding-field">
                  <label className="profile-onboarding-label" htmlFor="serviceRegion">
                    SERVICE REGION
                  </label>
                  {operatingRegions.length === 0 ? (
                    <p className="profile-onboarding-hint">
                      No operating regions yet. An admin can add them under Regions.
                    </p>
                  ) : (
                    <select
                      id="serviceRegion"
                      className="profile-onboarding-select"
                      value={extras.serviceRegionCode}
                      onChange={(e) => {
                        const code = e.target.value;
                        const region = operatingRegions.find((r) => r.code === code);
                        patchExtras({
                          serviceRegionCode: code,
                          typicalProjectArea: region?.name ?? "",
                        });
                      }}
                      disabled={fieldsLocked || loading}
                    >
                      <option value="">Select one region</option>
                      {operatingRegions.map((region) => (
                        <option key={region.code} value={region.code}>
                          {region.name}
                        </option>
                      ))}
                    </select>
                  )}
                  <p className="profile-onboarding-hint">
                    Defaults from your country (e.g. Canada → North America). Change if needed.
                  </p>
                </div>
              </div>
            </div>
          </section>

          <section className="profile-onboarding-section">
            <h2 className="profile-onboarding-section-title">
              CONTACT &amp; PROJECT PREFERENCES
            </h2>
            <div className="profile-onboarding-fields profile-onboarding-fields--2">
              <div className="profile-onboarding-field">
                <label className="profile-onboarding-label" htmlFor="primaryEmail">
                  PRIMARY EMAIL
                </label>
                <input
                  id="primaryEmail"
                  type="email"
                  className="profile-onboarding-input"
                  value={extras.primaryEmail}
                  readOnly
                  disabled
                  title="Account email — change it from Account Settings"
                />
                <p className="profile-onboarding-hint">
                  Account login email (change in Account Settings).
                </p>
              </div>
              <div className="profile-onboarding-field">
                <label className="profile-onboarding-label" htmlFor="phone">
                  PHONE
                </label>
                <input
                  id="phone"
                  type="tel"
                  className="profile-onboarding-input"
                  value={form.phone}
                  onChange={(e) => patchForm({ phone: e.target.value })}
                  disabled={fieldsLocked || loading}
                />
              </div>
              <div className="profile-onboarding-field">
                <label className="profile-onboarding-label" htmlFor="preferredContact">
                  PREFERRED CONTACT
                </label>
                <select
                  id="preferredContact"
                  className="profile-onboarding-select"
                  value={extras.preferredContact}
                  onChange={(e) =>
                    patchExtras({
                      preferredContact: e.target.value as ClientUiExtras["preferredContact"],
                    })
                  }
                  disabled={fieldsLocked || loading}
                >
                  {PREFERRED_CONTACTS.map((option) => (
                    <option key={option} value={option}>
                      {option}
                    </option>
                  ))}
                </select>
              </div>
            </div>
          </section>

          <section className="profile-onboarding-section">
            <h2 className="profile-onboarding-section-title">PROJECT TYPES NEEDED</h2>
            <div className="profile-onboarding-chips">
              {CLIENT_PROFILE_PROJECT_CHIPS.map((chip) => (
                <button
                  key={chip}
                  type="button"
                  className={`profile-onboarding-chip${extras.projectTypes.includes(chip) ? " profile-onboarding-chip--active" : ""}`}
                  disabled={fieldsLocked || loading}
                  onClick={() => toggleProjectType(chip)}
                >
                  {chip}
                </button>
              ))}
            </div>
          </section>

          <section className="profile-onboarding-section">
            <h2 className="profile-onboarding-section-title">HIRING READINESS</h2>
            <div className="profile-onboarding-status-row">
              <span className="profile-onboarding-status-label">Payment Method</span>
              <span
                className={`profile-onboarding-strength-pill profile-onboarding-strength-pill--${extras.paymentConnected ? "done" : "missing"}`}
              >
                {extras.paymentConnected ? "CONNECTED" : "PENDING"}
              </span>
            </div>
            <div className="profile-onboarding-fields profile-onboarding-fields--2" style={{ marginTop: "1rem" }}>
              <div className="profile-onboarding-field">
                <label className="profile-onboarding-label" htmlFor="billingEmail">
                  BILLING EMAIL
                </label>
                <input
                  id="billingEmail"
                  className="profile-onboarding-input"
                  value={extras.billingEmail}
                  onChange={(e) => patchExtras({ billingEmail: e.target.value })}
                  disabled={fieldsLocked || loading}
                />
              </div>
              <div className="profile-onboarding-field">
                <label className="profile-onboarding-label" htmlFor="defaultBudgetRange">
                  DEFAULT BUDGET RANGE
                </label>
                <select
                  id="defaultBudgetRange"
                  className="profile-onboarding-select"
                  value={extras.defaultBudgetRange}
                  onChange={(e) =>
                    patchExtras({ defaultBudgetRange: e.target.value })
                  }
                  disabled={fieldsLocked || loading}
                >
                  <option value="">Select a range</option>
                  {CLIENT_BUDGET_RANGES.map((range) => (
                    <option key={range} value={range}>
                      {range}
                    </option>
                  ))}
                  {extras.defaultBudgetRange &&
                  !(CLIENT_BUDGET_RANGES as readonly string[]).includes(
                    extras.defaultBudgetRange,
                  ) ? (
                    <option value={extras.defaultBudgetRange}>
                      {extras.defaultBudgetRange} (custom)
                    </option>
                  ) : null}
                </select>
              </div>
              <div className="profile-onboarding-field">
                <label className="profile-onboarding-label" htmlFor="approvalContact">
                  AUTHORIZED REPRESENTATIVE NAME
                </label>
                <input
                  id="approvalContact"
                  className="profile-onboarding-input"
                  value={extras.approvalContact}
                  onChange={(e) => patchExtras({ approvalContact: e.target.value })}
                  disabled={fieldsLocked || loading}
                  autoComplete="name"
                />
              </div>
            </div>
            <p className="mt-3 text-xs text-ras-soft">
              Payment integration pending (M12).{" "}
              <Link href="/dashboard/client/payments" className="text-gold hover:underline">
                Billing →
              </Link>
            </p>
          </section>
        </div>

        <ProfileStrengthPanel
          title="ONBOARDING STATUS"
          pct={strength.pct}
          subtitle="CLIENT PROFILE COMPLETE"
          items={strength.items}
        />
      </div>

      <div className="profile-onboarding-actions">
        {canEdit && !needsOnboarding && !isEditing ? (
          <button
            type="button"
            className="profile-onboarding-btn-gold"
            onClick={() => setIsEditing(true)}
          >
            Edit profile
          </button>
        ) : null}
        {canEdit && (needsOnboarding || isEditing) ? (
          <>
            {!needsOnboarding ? (
              <button
                type="button"
                className="profile-onboarding-btn-outline"
                disabled={loading}
                onClick={() => setIsEditing(false)}
              >
                Cancel
              </button>
            ) : null}
            <button type="submit" className="profile-onboarding-btn-gold" disabled={loading}>
              {loading ? "Saving…" : "Save Profile"}
            </button>
          </>
        ) : null}
      </div>

      {editorSrc ? (
        <AvatarFrameEditor
          src={editorSrc}
          onCancel={handleEditorCancel}
          onSave={handleEditorSave}
        />
      ) : null}
    </form>
  );
}

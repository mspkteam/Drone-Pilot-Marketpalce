import type { ClientNotificationPreferences } from "@/lib/client/settings-notifications";

export type ClientPreferredContact = "Email" | "Phone" | "Text";

export type ClientProfilePreferences = {
  roleTitle?: string;
  preferredContact?: ClientPreferredContact;
  typicalProjectArea?: string;
  defaultBudgetRange?: string;
  approvalContact?: string;
  billingEmail?: string;
  projectTypes?: string[];
  logoPath?: string | null;
  /** Legal / invoicing name (falls back to contactName). */
  legalName?: string;
  /** Optional business tax / VAT ID (clients only; never pilot SSN). */
  taxId?: string;
  taxIdRequired?: boolean;
  notifications?: ClientNotificationPreferences;
};

export const CLIENT_PROFILE_PREFERENCES_DEFAULTS: ClientProfilePreferences = {
  roleTitle: "",
  preferredContact: "Email",
  typicalProjectArea: "",
  defaultBudgetRange: "",
  approvalContact: "",
  billingEmail: "",
  projectTypes: [],
  logoPath: null,
  legalName: "",
  taxId: "",
  taxIdRequired: false,
  notifications: undefined,
};

/** Map legacy stored value "Messages" → "Text". */
export function normalizePreferredContact(
  value: string | null | undefined,
): ClientPreferredContact {
  if (value === "Messages" || value === "Text") return "Text";
  if (value === "Phone") return "Phone";
  if (value === "Email") return "Email";
  return "Email";
}

export function parseClientProfilePreferences(
  json: string | null | undefined,
): ClientProfilePreferences {
  if (!json?.trim()) {
    return { ...CLIENT_PROFILE_PREFERENCES_DEFAULTS };
  }

  try {
    const parsed = JSON.parse(json) as Partial<ClientProfilePreferences> & {
      preferredContact?: string;
    };
    const preferredContact = normalizePreferredContact(parsed.preferredContact);

    return {
      ...CLIENT_PROFILE_PREFERENCES_DEFAULTS,
      ...parsed,
      preferredContact,
      projectTypes: Array.isArray(parsed.projectTypes)
        ? parsed.projectTypes.filter((item) => typeof item === "string")
        : [],
      notifications: normalizeNotificationPreferences(parsed.notifications),
    };
  } catch {
    return { ...CLIENT_PROFILE_PREFERENCES_DEFAULTS };
  }
}

export function serializeClientProfilePreferences(
  preferences: ClientProfilePreferences | null | undefined,
): string | null {
  if (!preferences) return null;

  const normalized = normalizeClientProfilePreferencesInput(preferences);
  const hasValue =
    Boolean(normalized.roleTitle?.trim()) ||
    Boolean(normalized.typicalProjectArea?.trim()) ||
    Boolean(normalized.defaultBudgetRange?.trim()) ||
    Boolean(normalized.approvalContact?.trim()) ||
    Boolean(normalized.billingEmail?.trim()) ||
    Boolean(normalized.logoPath) ||
    Boolean(normalized.legalName?.trim()) ||
    Boolean(normalized.taxId?.trim()) ||
    normalized.taxIdRequired === true ||
    (normalized.projectTypes?.length ?? 0) > 0 ||
    normalized.preferredContact !== "Email" ||
    normalized.notifications != null;

  if (!hasValue) return null;
  return JSON.stringify(normalized);
}

export function mergeClientProfilePreferences(
  existingJson: string | null | undefined,
  patch: Partial<ClientProfilePreferences> | null | undefined,
): ClientProfilePreferences {
  const current = parseClientProfilePreferences(existingJson);
  if (!patch) return current;

  const next: ClientProfilePreferences = { ...current };

  if (Object.prototype.hasOwnProperty.call(patch, "roleTitle")) {
    next.roleTitle = patch.roleTitle?.trim() ?? "";
  }
  if (Object.prototype.hasOwnProperty.call(patch, "preferredContact")) {
    next.preferredContact = normalizePreferredContact(
      patch.preferredContact as string | undefined,
    );
  }
  if (Object.prototype.hasOwnProperty.call(patch, "typicalProjectArea")) {
    next.typicalProjectArea = patch.typicalProjectArea?.trim() ?? "";
  }
  if (Object.prototype.hasOwnProperty.call(patch, "defaultBudgetRange")) {
    next.defaultBudgetRange = patch.defaultBudgetRange?.trim() ?? "";
  }
  if (Object.prototype.hasOwnProperty.call(patch, "approvalContact")) {
    next.approvalContact = patch.approvalContact?.trim() ?? "";
  }
  if (Object.prototype.hasOwnProperty.call(patch, "billingEmail")) {
    next.billingEmail = patch.billingEmail?.trim() ?? "";
  }
  if (Object.prototype.hasOwnProperty.call(patch, "projectTypes")) {
    next.projectTypes = Array.isArray(patch.projectTypes)
      ? patch.projectTypes.filter((item) => typeof item === "string")
      : [];
  }
  if (Object.prototype.hasOwnProperty.call(patch, "logoPath")) {
    next.logoPath = patch.logoPath ?? null;
  }
  if (Object.prototype.hasOwnProperty.call(patch, "legalName")) {
    next.legalName = patch.legalName?.trim() ?? "";
  }
  if (Object.prototype.hasOwnProperty.call(patch, "taxId")) {
    next.taxId = patch.taxId?.trim() ?? "";
  }
  if (Object.prototype.hasOwnProperty.call(patch, "taxIdRequired")) {
    next.taxIdRequired = Boolean(patch.taxIdRequired);
  }
  if (Object.prototype.hasOwnProperty.call(patch, "notifications")) {
    next.notifications = normalizeNotificationPreferences(patch.notifications);
  }

  return normalizeClientProfilePreferencesInput(next);
}

export function normalizeClientProfilePreferencesInput(
  input: Partial<ClientProfilePreferences>,
): ClientProfilePreferences {
  const preferredContact = normalizePreferredContact(
    input.preferredContact as string | undefined,
  );

  return {
    roleTitle: input.roleTitle?.trim() ?? "",
    preferredContact,
    typicalProjectArea: input.typicalProjectArea?.trim() ?? "",
    defaultBudgetRange: input.defaultBudgetRange?.trim() ?? "",
    approvalContact: input.approvalContact?.trim() ?? "",
    billingEmail: input.billingEmail?.trim() ?? "",
    projectTypes: Array.isArray(input.projectTypes)
      ? input.projectTypes.map((item) => item.trim()).filter(Boolean)
      : [],
    logoPath: input.logoPath ?? null,
    legalName: input.legalName?.trim() ?? "",
    taxId: input.taxId?.trim() ?? "",
    taxIdRequired: input.taxIdRequired === true,
    notifications: normalizeNotificationPreferences(input.notifications),
  };
}

export function clientAvatarUrlFromPreferencesJson(
  json: string | null | undefined,
): string | null {
  return parseClientProfilePreferences(json).logoPath ?? null;
}

function normalizeNotificationPreferences(
  input: Partial<ClientNotificationPreferences> | null | undefined,
): ClientNotificationPreferences | undefined {
  if (!input) return undefined;

  return {
    emailUpdates: input.emailUpdates ?? true,
    newBids: input.newBids ?? true,
    messages: input.messages ?? true,
    projectUpdates: input.projectUpdates ?? false,
  };
}

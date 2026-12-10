/** Dial-code catalog for professional phone inputs (national digit limits). */

export type PhoneCountry = {
  iso2: string;
  name: string;
  dial: string;
  /** Inclusive national significant number length (digits only). */
  minNational: number;
  maxNational: number;
  priority?: number;
};

/**
 * Common marketplace countries first; lengths follow typical national
 * numbering plans (not exhaustive of every territory exception).
 */
export const PHONE_COUNTRIES: PhoneCountry[] = [
  { iso2: "US", name: "United States", dial: "1", minNational: 10, maxNational: 10, priority: 1 },
  { iso2: "CA", name: "Canada", dial: "1", minNational: 10, maxNational: 10, priority: 2 },
  { iso2: "GB", name: "United Kingdom", dial: "44", minNational: 10, maxNational: 10, priority: 3 },
  { iso2: "AU", name: "Australia", dial: "61", minNational: 9, maxNational: 9, priority: 4 },
  { iso2: "NZ", name: "New Zealand", dial: "64", minNational: 8, maxNational: 10 },
  { iso2: "IE", name: "Ireland", dial: "353", minNational: 9, maxNational: 9 },
  { iso2: "MX", name: "Mexico", dial: "52", minNational: 10, maxNational: 10 },
  { iso2: "DE", name: "Germany", dial: "49", minNational: 10, maxNational: 11 },
  { iso2: "FR", name: "France", dial: "33", minNational: 9, maxNational: 9 },
  { iso2: "ES", name: "Spain", dial: "34", minNational: 9, maxNational: 9 },
  { iso2: "IT", name: "Italy", dial: "39", minNational: 9, maxNational: 10 },
  { iso2: "NL", name: "Netherlands", dial: "31", minNational: 9, maxNational: 9 },
  { iso2: "BE", name: "Belgium", dial: "32", minNational: 8, maxNational: 9 },
  { iso2: "CH", name: "Switzerland", dial: "41", minNational: 9, maxNational: 9 },
  { iso2: "AT", name: "Austria", dial: "43", minNational: 10, maxNational: 11 },
  { iso2: "SE", name: "Sweden", dial: "46", minNational: 9, maxNational: 9 },
  { iso2: "NO", name: "Norway", dial: "47", minNational: 8, maxNational: 8 },
  { iso2: "DK", name: "Denmark", dial: "45", minNational: 8, maxNational: 8 },
  { iso2: "FI", name: "Finland", dial: "358", minNational: 9, maxNational: 10 },
  { iso2: "PT", name: "Portugal", dial: "351", minNational: 9, maxNational: 9 },
  { iso2: "PL", name: "Poland", dial: "48", minNational: 9, maxNational: 9 },
  { iso2: "CZ", name: "Czech Republic", dial: "420", minNational: 9, maxNational: 9 },
  { iso2: "IN", name: "India", dial: "91", minNational: 10, maxNational: 10 },
  { iso2: "JP", name: "Japan", dial: "81", minNational: 10, maxNational: 10 },
  { iso2: "KR", name: "South Korea", dial: "82", minNational: 9, maxNational: 10 },
  { iso2: "SG", name: "Singapore", dial: "65", minNational: 8, maxNational: 8 },
  { iso2: "AE", name: "United Arab Emirates", dial: "971", minNational: 9, maxNational: 9 },
  { iso2: "SA", name: "Saudi Arabia", dial: "966", minNational: 9, maxNational: 9 },
  { iso2: "ZA", name: "South Africa", dial: "27", minNational: 9, maxNational: 9 },
  { iso2: "BR", name: "Brazil", dial: "55", minNational: 10, maxNational: 11 },
  { iso2: "AR", name: "Argentina", dial: "54", minNational: 10, maxNational: 10 },
  { iso2: "CL", name: "Chile", dial: "56", minNational: 9, maxNational: 9 },
  { iso2: "CO", name: "Colombia", dial: "57", minNational: 10, maxNational: 10 },
  { iso2: "PH", name: "Philippines", dial: "63", minNational: 10, maxNational: 10 },
  { iso2: "ID", name: "Indonesia", dial: "62", minNational: 9, maxNational: 11 },
  { iso2: "MY", name: "Malaysia", dial: "60", minNational: 9, maxNational: 10 },
  { iso2: "TH", name: "Thailand", dial: "66", minNational: 9, maxNational: 9 },
  { iso2: "VN", name: "Vietnam", dial: "84", minNational: 9, maxNational: 10 },
  { iso2: "CN", name: "China", dial: "86", minNational: 11, maxNational: 11 },
  { iso2: "TW", name: "Taiwan", dial: "886", minNational: 9, maxNational: 9 },
  { iso2: "HK", name: "Hong Kong", dial: "852", minNational: 8, maxNational: 8 },
  { iso2: "IL", name: "Israel", dial: "972", minNational: 9, maxNational: 9 },
  { iso2: "TR", name: "Turkey", dial: "90", minNational: 10, maxNational: 10 },
  { iso2: "GR", name: "Greece", dial: "30", minNational: 10, maxNational: 10 },
  { iso2: "RO", name: "Romania", dial: "40", minNational: 9, maxNational: 9 },
  { iso2: "HU", name: "Hungary", dial: "36", minNational: 8, maxNational: 9 },
  { iso2: "UA", name: "Ukraine", dial: "380", minNational: 9, maxNational: 9 },
  { iso2: "EG", name: "Egypt", dial: "20", minNational: 10, maxNational: 10 },
  { iso2: "NG", name: "Nigeria", dial: "234", minNational: 10, maxNational: 10 },
  { iso2: "KE", name: "Kenya", dial: "254", minNational: 9, maxNational: 9 },
];

export const DEFAULT_PHONE_COUNTRY_ISO2 = "US";

export function getPhoneCountry(iso2: string): PhoneCountry {
  return (
    PHONE_COUNTRIES.find((c) => c.iso2 === iso2) ??
    PHONE_COUNTRIES.find((c) => c.iso2 === DEFAULT_PHONE_COUNTRY_ISO2)!
  );
}

export function digitsOnly(value: string): string {
  return value.replace(/\D/g, "");
}

export type ParsedPhone = {
  iso2: string;
  dial: string;
  national: string;
  e164: string;
};

/** Best-effort parse of stored E.164 / free-text numbers into country + national. */
export function parseStoredPhone(raw: string | null | undefined): ParsedPhone | null {
  if (!raw?.trim()) return null;
  const trimmed = raw.trim();
  const digits = digitsOnly(trimmed);
  if (!digits) return null;

  const withPlus = trimmed.startsWith("+");
  const sorted = [...PHONE_COUNTRIES].sort((a, b) => b.dial.length - a.dial.length);

  if (withPlus || digits.length > 10) {
    for (const country of sorted) {
      if (!digits.startsWith(country.dial)) continue;
      const national = digits.slice(country.dial.length);
      if (
        national.length >= country.minNational &&
        national.length <= country.maxNational
      ) {
        return {
          iso2: country.iso2,
          dial: country.dial,
          national,
          e164: `+${country.dial}${national}`,
        };
      }
    }
  }

  const fallback = getPhoneCountry(DEFAULT_PHONE_COUNTRY_ISO2);
  const national = digits.length > fallback.maxNational
    ? digits.slice(-fallback.maxNational)
    : digits;
  return {
    iso2: fallback.iso2,
    dial: fallback.dial,
    national,
    e164: national ? `+${fallback.dial}${national}` : "",
  };
}

export function formatPhoneE164(iso2: string, nationalRaw: string): string {
  const country = getPhoneCountry(iso2);
  let national = digitsOnly(nationalRaw);
  if (national.startsWith("0")) {
    national = national.replace(/^0+/, "");
  }
  national = national.slice(0, country.maxNational);
  if (!national) return "";
  return `+${country.dial}${national}`;
}

export function validatePhoneParts(
  iso2: string,
  nationalRaw: string,
  options?: { required?: boolean },
): { ok: true; e164: string | null } | { ok: false; error: string } {
  const country = getPhoneCountry(iso2);
  let national = digitsOnly(nationalRaw);
  if (national.startsWith("0")) {
    national = national.replace(/^0+/, "");
  }

  if (!national) {
    if (options?.required) {
      return { ok: false, error: "Phone number is required." };
    }
    return { ok: true, e164: null };
  }

  if (
    national.length < country.minNational ||
    national.length > country.maxNational
  ) {
    const label =
      country.minNational === country.maxNational
        ? `${country.minNational} digits`
        : `${country.minNational}–${country.maxNational} digits`;
    return {
      ok: false,
      error: `${country.name} numbers need ${label} after +${country.dial}.`,
    };
  }

  return { ok: true, e164: `+${country.dial}${national}` };
}

export function validatePhoneValue(
  raw: string | null | undefined,
  options?: { required?: boolean },
): { ok: true; e164: string | null } | { ok: false; error: string } {
  if (!raw?.trim()) {
    if (options?.required) {
      return { ok: false, error: "Phone number is required." };
    }
    return { ok: true, e164: null };
  }
  const parsed = parseStoredPhone(raw);
  if (!parsed) {
    return { ok: false, error: "Enter a valid phone number with country code." };
  }
  return validatePhoneParts(parsed.iso2, parsed.national, options);
}

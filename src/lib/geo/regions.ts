/**
 * Prepared region / state options for location dropdowns.
 * Values match what the app already stores (e.g. TX, ON).
 */

import { regionCodeFromCountry } from "@/lib/format/timezone";

/** Pick a marketplace operating-region code from country when the pilot/client left it blank. */
export function suggestOperatingRegionCode(
  country: string | null | undefined,
  availableCodes: readonly string[],
): string {
  if (!availableCodes.length) return "";
  const suggested = regionCodeFromCountry(country);
  if (!suggested) return "";
  const match = availableCodes.find(
    (code) => code.trim().toLowerCase() === suggested,
  );
  return match ?? "";
}

/** Keep a saved code if still valid; otherwise suggest from country. */
export function resolveOperatingRegionCode(
  savedCode: string | null | undefined,
  country: string | null | undefined,
  availableCodes: readonly string[],
): string {
  const saved = (savedCode ?? "").trim();
  if (
    saved &&
    availableCodes.some((code) => code.trim().toLowerCase() === saved.toLowerCase())
  ) {
    return (
      availableCodes.find(
        (code) => code.trim().toLowerCase() === saved.toLowerCase(),
      ) ?? saved
    );
  }
  return suggestOperatingRegionCode(country, availableCodes);
}

export type RegionOption = {
  code: string;
  label: string;
};

export const US_STATE_OPTIONS: readonly RegionOption[] = [
  { code: "AL", label: "Alabama" },
  { code: "AK", label: "Alaska" },
  { code: "AZ", label: "Arizona" },
  { code: "AR", label: "Arkansas" },
  { code: "CA", label: "California" },
  { code: "CO", label: "Colorado" },
  { code: "CT", label: "Connecticut" },
  { code: "DE", label: "Delaware" },
  { code: "DC", label: "District of Columbia" },
  { code: "FL", label: "Florida" },
  { code: "GA", label: "Georgia" },
  { code: "HI", label: "Hawaii" },
  { code: "ID", label: "Idaho" },
  { code: "IL", label: "Illinois" },
  { code: "IN", label: "Indiana" },
  { code: "IA", label: "Iowa" },
  { code: "KS", label: "Kansas" },
  { code: "KY", label: "Kentucky" },
  { code: "LA", label: "Louisiana" },
  { code: "ME", label: "Maine" },
  { code: "MD", label: "Maryland" },
  { code: "MA", label: "Massachusetts" },
  { code: "MI", label: "Michigan" },
  { code: "MN", label: "Minnesota" },
  { code: "MS", label: "Mississippi" },
  { code: "MO", label: "Missouri" },
  { code: "MT", label: "Montana" },
  { code: "NE", label: "Nebraska" },
  { code: "NV", label: "Nevada" },
  { code: "NH", label: "New Hampshire" },
  { code: "NJ", label: "New Jersey" },
  { code: "NM", label: "New Mexico" },
  { code: "NY", label: "New York" },
  { code: "NC", label: "North Carolina" },
  { code: "ND", label: "North Dakota" },
  { code: "OH", label: "Ohio" },
  { code: "OK", label: "Oklahoma" },
  { code: "OR", label: "Oregon" },
  { code: "PA", label: "Pennsylvania" },
  { code: "RI", label: "Rhode Island" },
  { code: "SC", label: "South Carolina" },
  { code: "SD", label: "South Dakota" },
  { code: "TN", label: "Tennessee" },
  { code: "TX", label: "Texas" },
  { code: "UT", label: "Utah" },
  { code: "VT", label: "Vermont" },
  { code: "VA", label: "Virginia" },
  { code: "WA", label: "Washington" },
  { code: "WV", label: "West Virginia" },
  { code: "WI", label: "Wisconsin" },
  { code: "WY", label: "Wyoming" },
] as const;

export const CA_PROVINCE_OPTIONS: readonly RegionOption[] = [
  { code: "AB", label: "Alberta" },
  { code: "BC", label: "British Columbia" },
  { code: "MB", label: "Manitoba" },
  { code: "NB", label: "New Brunswick" },
  { code: "NL", label: "Newfoundland and Labrador" },
  { code: "NS", label: "Nova Scotia" },
  { code: "NT", label: "Northwest Territories" },
  { code: "NU", label: "Nunavut" },
  { code: "ON", label: "Ontario" },
  { code: "PE", label: "Prince Edward Island" },
  { code: "QC", label: "Quebec" },
  { code: "SK", label: "Saskatchewan" },
  { code: "YT", label: "Yukon" },
] as const;

/** Common service radii admins can pick without typing (km). */
export const SERVICE_RADIUS_KM_OPTIONS = [
  25, 50, 80, 100, 150, 200, 250, 500,
] as const;

/** Common service radii on the pilot profile form (miles). */
export const SERVICE_RADIUS_MI_OPTIONS = [
  25, 50, 80, 100, 120, 150, 200, 250,
] as const;

export function regionOptionsForCountry(
  country: string | null | undefined,
): readonly RegionOption[] | null {
  const normalized = (country ?? "").trim().toLowerCase();
  if (normalized === "united states" || normalized === "usa" || normalized === "us") {
    return US_STATE_OPTIONS;
  }
  if (normalized === "canada") {
    return CA_PROVINCE_OPTIONS;
  }
  return null;
}

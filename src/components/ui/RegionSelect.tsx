"use client";

import { regionOptionsForCountry } from "@/lib/geo/regions";
import { cn } from "@/lib/utils";

type RegionSelectProps = {
  id: string;
  country: string;
  value: string;
  onChange: (value: string) => void;
  disabled?: boolean;
  className?: string;
};

/**
 * State / province dropdown when the country has a prepared list (US, Canada).
 * Falls back to a text field for other countries.
 */
export function RegionSelect({
  id,
  country,
  value,
  onChange,
  disabled,
  className,
}: RegionSelectProps) {
  const prepared = regionOptionsForCountry(country);
  if (!prepared) {
    return (
      <input
        id={id}
        className={cn(className)}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        disabled={disabled}
        placeholder="State / region"
        autoComplete="address-level1"
      />
    );
  }

  const codes = prepared.map((option) => option.code);
  const options =
    value && !codes.includes(value)
      ? [{ code: value, label: value }, ...prepared]
      : prepared;

  return (
    <select
      id={id}
      className={cn(className)}
      value={value}
      disabled={disabled}
      onChange={(e) => onChange(e.target.value)}
    >
      <option value="">Select state / region</option>
      {options.map((option) => (
        <option key={option.code} value={option.code}>
          {option.label} ({option.code})
        </option>
      ))}
    </select>
  );
}

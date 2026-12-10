"use client";

import { useEffect, useId, useMemo, useRef, useState } from "react";
import {
  DEFAULT_PHONE_COUNTRY_ISO2,
  PHONE_COUNTRIES,
  digitsOnly,
  formatPhoneE164,
  getPhoneCountry,
  parseStoredPhone,
} from "@/lib/phone/countries";
import { cn } from "@/lib/utils";

type PhoneInputProps = {
  id?: string;
  value: string;
  onChange: (e164: string) => void;
  disabled?: boolean;
  required?: boolean;
  className?: string;
  /** @deprecated Kept for call-site compatibility; ignored (single field chrome). */
  selectClassName?: string;
  /** @deprecated Kept for call-site compatibility; ignored (single field chrome). */
  inputClassName?: string;
  autoComplete?: string;
  name?: string;
  "aria-label"?: string;
};

/**
 * Single phone field: compact country dial selector + national number,
 * same pattern as common auth / checkout UIs.
 */
export function PhoneInput({
  id,
  value,
  onChange,
  disabled,
  required,
  className,
  autoComplete = "tel-national",
  name,
  "aria-label": ariaLabel,
}: PhoneInputProps) {
  const autoId = useId();
  const fieldId = id ?? autoId;
  const countrySelectId = `${fieldId}-country`;
  const lastEmitted = useRef(value);

  const [iso2, setIso2] = useState(
    () => parseStoredPhone(value)?.iso2 ?? DEFAULT_PHONE_COUNTRY_ISO2,
  );
  const [national, setNational] = useState(
    () => parseStoredPhone(value)?.national ?? "",
  );

  useEffect(() => {
    if (value === lastEmitted.current) return;
    lastEmitted.current = value;
    if (!value?.trim()) {
      setNational("");
      return;
    }
    const parsed = parseStoredPhone(value);
    if (!parsed) return;
    setIso2(parsed.iso2);
    setNational(parsed.national);
  }, [value]);

  const country = getPhoneCountry(iso2);
  const maxLen = country.maxNational;

  function emit(nextIso2: string, nextNational: string) {
    const e164 = formatPhoneE164(nextIso2, nextNational);
    lastEmitted.current = e164;
    onChange(e164);
  }

  const options = useMemo(
    () =>
      [...PHONE_COUNTRIES].sort((a, b) => {
        const pa = a.priority ?? 100;
        const pb = b.priority ?? 100;
        if (pa !== pb) return pa - pb;
        return a.name.localeCompare(b.name);
      }),
    [],
  );

  return (
    <div
      className={cn("phone-input", disabled && "phone-input--disabled", className)}
    >
      <select
        id={countrySelectId}
        className="phone-input-country"
        value={iso2}
        disabled={disabled}
        aria-label="Country calling code"
        title={country.name}
        onChange={(e) => {
          const nextIso = e.target.value;
          setIso2(nextIso);
          const nextCountry = getPhoneCountry(nextIso);
          const clipped = digitsOnly(national).slice(0, nextCountry.maxNational);
          setNational(clipped);
          emit(nextIso, clipped);
        }}
      >
        {options.map((c) => (
          <option key={c.iso2} value={c.iso2}>
            {c.iso2} +{c.dial}
          </option>
        ))}
      </select>
      <input
        id={fieldId}
        type="tel"
        inputMode="numeric"
        name={name}
        className="phone-input-national"
        value={national}
        disabled={disabled}
        required={required}
        autoComplete={autoComplete}
        aria-label={ariaLabel ?? "Phone number"}
        maxLength={maxLen}
        placeholder="Phone number"
        onChange={(e) => {
          const next = digitsOnly(e.target.value).slice(0, maxLen);
          setNational(next);
          emit(iso2, next);
        }}
      />
    </div>
  );
}

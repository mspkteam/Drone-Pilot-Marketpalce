"use client";

import { FormField, inputClassName } from "@/components/ui/FormField";
import { PhoneInput } from "@/components/ui/PhoneInput";
import type { ClientProfileDto } from "@/types/client";

export type ClientFormState = {
  companyName: string;
  contactName: string;
  phone: string;
  billingLine1: string;
  billingCity: string;
  billingRegion: string;
  billingCountry: string;
  billingPostalCode: string;
};

export const emptyClientFormState: ClientFormState = {
  companyName: "",
  contactName: "",
  phone: "",
  billingLine1: "",
  billingCity: "",
  billingRegion: "",
  billingCountry: "",
  billingPostalCode: "",
};

export type ClientFormSection = "basic" | "company" | "contact";

type ClientProfileFormFieldsProps = {
  form: ClientFormState;
  onChange: (patch: Partial<ClientFormState>) => void;
  disabled?: boolean;
  section?: ClientFormSection;
};

function showClientSection(
  section: ClientFormSection | undefined,
  target: ClientFormSection,
) {
  return !section || section === target;
}

export function ClientProfileFormFields({
  form,
  onChange,
  disabled,
  section,
}: ClientProfileFormFieldsProps) {
  return (
    <div className="space-y-8">
      {showClientSection(section, "basic") ? (
      <section className="space-y-4">
        <h2 className="text-lg font-semibold text-gold-light">Basic information</h2>
        <FormField
          label="Your name"
          htmlFor="contactName"
          hint="Primary contact for job postings and bookings."
          required
        >
          <input
            id="contactName"
            className={inputClassName}
            value={form.contactName}
            onChange={(e) => onChange({ contactName: e.target.value })}
            disabled={disabled}
            required
          />
        </FormField>
      </section>
      ) : null}

      {showClientSection(section, "company") ? (
      <section className="space-y-4">
        <h2 className="text-lg font-semibold text-gold-light">Company details</h2>
        <FormField
          label="Company name"
          htmlFor="companyName"
          hint="Optional — for business clients."
        >
          <input
            id="companyName"
            className={inputClassName}
            value={form.companyName}
            onChange={(e) => onChange({ companyName: e.target.value })}
            disabled={disabled}
          />
        </FormField>
      </section>
      ) : null}

      {showClientSection(section, "contact") ? (
      <section className="space-y-4">
        <h2 className="text-lg font-semibold text-gold-light">Contact details</h2>
        <FormField
          label="Phone"
          htmlFor="phone"
          hint="Country code + national number"
        >
          <PhoneInput
            id="phone"
            value={form.phone}
            onChange={(phone) => onChange({ phone })}
            disabled={disabled}
          />
        </FormField>
        <h3 className="pt-2 text-sm font-medium text-foreground">Billing address</h3>
        <p className="text-sm text-muted-foreground">
          Optional for now — used for invoices when payments launch (M12).
        </p>
        <FormField label="Address line" htmlFor="billingLine1">
          <input
            id="billingLine1"
            className={inputClassName}
            value={form.billingLine1}
            onChange={(e) => onChange({ billingLine1: e.target.value })}
            disabled={disabled}
          />
        </FormField>
        <div className="grid gap-4 sm:grid-cols-2">
          <FormField label="City" htmlFor="billingCity">
            <input
              id="billingCity"
              className={inputClassName}
              value={form.billingCity}
              onChange={(e) => onChange({ billingCity: e.target.value })}
              disabled={disabled}
            />
          </FormField>
          <FormField label="State / region" htmlFor="billingRegion">
            <input
              id="billingRegion"
              className={inputClassName}
              value={form.billingRegion}
              onChange={(e) => onChange({ billingRegion: e.target.value })}
              disabled={disabled}
            />
          </FormField>
          <FormField label="Country" htmlFor="billingCountry">
            <input
              id="billingCountry"
              className={inputClassName}
              value={form.billingCountry}
              onChange={(e) => onChange({ billingCountry: e.target.value })}
              disabled={disabled}
            />
          </FormField>
          <FormField label="Postal code" htmlFor="billingPostalCode">
            <input
              id="billingPostalCode"
              className={inputClassName}
              value={form.billingPostalCode}
              onChange={(e) => onChange({ billingPostalCode: e.target.value })}
              disabled={disabled}
            />
          </FormField>
        </div>
      </section>
      ) : null}
    </div>
  );
}

export function clientFormToPayload(
  form: ClientFormState,
  completeOnboarding: boolean,
) {
  return {
    companyName: form.companyName || null,
    contactName: form.contactName,
    phone: form.phone || null,
    billingAddress: {
      line1: form.billingLine1 || undefined,
      city: form.billingCity || undefined,
      region: form.billingRegion || undefined,
      country: form.billingCountry || undefined,
      postalCode: form.billingPostalCode || undefined,
    },
    completeOnboarding,
  };
}

export function clientDtoToFormState(profile: ClientProfileDto): ClientFormState {
  const billing = profile.billingAddress;
  return {
    companyName: profile.companyName ?? "",
    contactName: profile.contactName,
    phone: profile.phone ?? "",
    billingLine1: billing?.line1 ?? "",
    billingCity: billing?.city ?? "",
    billingRegion: billing?.region ?? "",
    billingCountry: billing?.country ?? "",
    billingPostalCode: billing?.postalCode ?? "",
  };
}

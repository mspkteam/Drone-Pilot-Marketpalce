export type InvoicePlatformProfile = {
  legalName: string;
  addressLines: string[];
  taxId: string | null;
  supportEmail: string;
};

function envText(value: string | undefined): string | null {
  const trimmed = value?.trim() ?? "";
  if (!trimmed) return null;
  if (/^(null|undefined|none|n\/a)$/i.test(trimmed)) return null;
  return trimmed;
}

function invoiceLegalName(): string {
  const configured = envText(process.env.INVOICE_LEGAL_NAME);
  // Legacy env values from earlier branding — never print the old product name.
  if (!configured || /drone\s*pilot\s*platform/i.test(configured)) {
    return "Remote Air Service";
  }
  return configured;
}

/** Platform identity printed on invoice PDFs (env-overridable). */
export function getInvoicePlatformProfile(): InvoicePlatformProfile {
  const legalName = invoiceLegalName();
  const addressRaw =
    envText(process.env.INVOICE_LEGAL_ADDRESS) ||
    "Remote aviation marketplace | United States";
  const taxId = envText(process.env.INVOICE_TAX_ID);
  const supportEmail =
    envText(process.env.INVOICE_SUPPORT_EMAIL) ||
    envText(
      process.env.EMAIL_FROM?.replace(/^.*<([^>]+)>.*$/, "$1"),
    ) ||
    "support@remoteairservice.com";

  return {
    legalName,
    addressLines: addressRaw
      .split("|")
      .map((line) => line.trim())
      .filter(Boolean),
    taxId,
    supportEmail,
  };
}

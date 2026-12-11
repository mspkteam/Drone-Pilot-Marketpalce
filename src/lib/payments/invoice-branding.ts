export type InvoicePlatformProfile = {
  legalName: string;
  addressLines: string[];
  taxId: string | null;
  supportEmail: string;
};

/** Platform identity printed on invoice PDFs (env-overridable). */
export function getInvoicePlatformProfile(): InvoicePlatformProfile {
  const legalName =
    process.env.INVOICE_LEGAL_NAME?.trim() || "Remote Air Services";
  const addressRaw =
    process.env.INVOICE_LEGAL_ADDRESS?.trim() ||
    "Remote aviation marketplace | United States";
  const taxId = process.env.INVOICE_TAX_ID?.trim() || null;
  const supportEmail =
    process.env.INVOICE_SUPPORT_EMAIL?.trim() ||
    process.env.EMAIL_FROM?.replace(/^.*<([^>]+)>.*$/, "$1").trim() ||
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

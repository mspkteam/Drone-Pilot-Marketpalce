/** Stable invoice label from a payment id (order-independent). */
export function invoiceLabelForPaymentId(paymentId: string): string {
  const suffix = paymentId.replace(/[^a-zA-Z0-9]/g, "").slice(-8).toUpperCase();
  return `INV-${suffix || "UNKNOWN"}`;
}

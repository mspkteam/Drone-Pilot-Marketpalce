/** Stable shop invoice label from a uniform order id. */
export function shopInvoiceLabelForOrderId(orderId: string): string {
  const suffix = orderId.replace(/[^a-zA-Z0-9]/g, "").slice(-8).toUpperCase();
  return `SHOP-INV-${suffix || "UNKNOWN"}`;
}

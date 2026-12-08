/** Stable shop invoice label from a UniformOrder id. */
export function invoiceLabelForShopOrderId(orderId: string): string {
  const suffix = orderId.replace(/[^a-zA-Z0-9]/g, "").slice(-8).toUpperCase();
  return `SHOP-INV-${suffix || "UNKNOWN"}`;
}

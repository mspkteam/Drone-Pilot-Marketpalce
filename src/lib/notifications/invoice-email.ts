import { sendBrandedEmail } from "@/lib/notifications/email";
import { buildInvoiceReceiptTemplate } from "@/lib/notifications/email-templates";
import { invoiceLabelForPaymentId } from "@/lib/payments/invoice-number";
import { getInvoiceForClientPayment } from "@/lib/payments/payment";
import { invoiceLabelForShopOrderId } from "@/lib/shop/invoice-number";
import { shopOrderInvoiceIsPayable } from "@/lib/shop/invoice-pdf";
import { getOrderForUser } from "@/lib/shop/shop";
import { prisma } from "@/lib/db";

async function userEmail(userId: string): Promise<string | null> {
  const user = await prisma.user.findUnique({
    where: { id: userId },
    select: { email: true },
  });
  return user?.email ?? null;
}

/** Email Uniform Shop invoice with a Pilot Orders deep link (no PDF attachment). */
export async function emailShopOrderInvoice(
  userId: string,
  orderId: string,
): Promise<boolean> {
  const order = await getOrderForUser(orderId, userId);
  if (!order || !shopOrderInvoiceIsPayable(order)) return false;

  const to = await userEmail(userId);
  if (!to) return false;

  const invoiceLabel = invoiceLabelForShopOrderId(order.id);
  const totalLabel = `${order.currency} ${order.total.toFixed(2)}`;
  // Dashboard order page (not /api) so officers auto-enter Pilot mode via middleware.
  const ctaHref = `/dashboard/pilot/shop/orders/${orderId}`;

  const content = buildInvoiceReceiptTemplate({
    invoiceLabel,
    summary: `Payment received for Uniform Shop order ${order.orderNumber} (${totalLabel}). Open the order to download your invoice PDF.`,
    ctaHref,
    ctaLabel: "View order",
  });

  return sendBrandedEmail(to, content);
}

/** Email job/escrow payment invoice with a client payments deep link (no PDF attachment). */
export async function emailJobPaymentInvoice(
  userId: string,
  paymentId: string,
): Promise<boolean> {
  const invoice = await getInvoiceForClientPayment(userId, paymentId);
  if (!invoice) return false;

  const to = await userEmail(userId);
  if (!to) return false;

  const invoiceLabel = invoice.invoiceLabel || invoiceLabelForPaymentId(paymentId);
  const ctaHref = `/dashboard/client/payments`;

  const content = buildInvoiceReceiptTemplate({
    invoiceLabel,
    summary: `Payment for "${invoice.booking.job.title}" (${invoice.currency} ${invoice.amountGross.toFixed(2)}) is on file. Funds remain in escrow until you approve delivery. Open Payments to download your invoice PDF.`,
    ctaHref,
    ctaLabel: "View payments",
  });

  return sendBrandedEmail(to, content);
}

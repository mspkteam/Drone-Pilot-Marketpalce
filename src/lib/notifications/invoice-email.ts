import {
  sendBrandedEmail,
  type EmailAttachment,
} from "@/lib/notifications/email";
import { buildInvoiceReceiptTemplate } from "@/lib/notifications/email-templates";
import { getInvoiceForClientPayment } from "@/lib/payments/payment";
import { renderPaymentInvoicePdf } from "@/lib/payments/invoice-pdf";
import { getPaidShopOrderInvoiceForPilot } from "@/lib/shop/invoice";
import { prisma } from "@/lib/db";

async function userEmail(userId: string): Promise<string | null> {
  const user = await prisma.user.findUnique({
    where: { id: userId },
    select: { email: true },
  });
  return user?.email ?? null;
}

function pdfAttachment(filename: string, pdf: Buffer): EmailAttachment {
  return {
    filename,
    content: pdf,
    contentType: "application/pdf",
  };
}

/** Email Uniform Shop invoice PDF with the shared RAS invoice template. */
export async function emailShopOrderInvoice(
  userId: string,
  orderId: string,
): Promise<boolean> {
  const invoice = await getPaidShopOrderInvoiceForPilot(orderId, userId);
  if (!invoice.ok) return false;

  const to = await userEmail(userId);
  if (!to) return false;

  const order = await prisma.uniformOrder.findFirst({
    where: { id: orderId, userId },
    select: { orderNumber: true, total: true, currency: true },
  });

  const totalLabel = order
    ? `${order.currency} ${order.total.toFixed(2)}`
    : "paid amount";
  const orderLabel = order?.orderNumber ?? "your order";
  const ctaHref = `/dashboard/pilot/shop/orders/${orderId}`;

  const content = buildInvoiceReceiptTemplate({
    invoiceLabel: invoice.filename.replace(/\.pdf$/i, ""),
    summary: `Payment received for Uniform Shop order ${orderLabel} (${totalLabel}).`,
    ctaHref,
    ctaLabel: "View order",
  });

  return sendBrandedEmail(to, content, {
    attachments: [pdfAttachment(invoice.filename, invoice.pdf)],
  });
}

/** Email job/escrow payment invoice PDF to the client payer. */
export async function emailJobPaymentInvoice(
  userId: string,
  paymentId: string,
): Promise<boolean> {
  const invoice = await getInvoiceForClientPayment(userId, paymentId);
  if (!invoice) return false;

  const to = await userEmail(userId);
  if (!to) return false;

  const pdf = await renderPaymentInvoicePdf(invoice);
  const filename = `${invoice.invoiceLabel}.pdf`;
  const ctaHref = `/dashboard/client/payments`;

  const content = buildInvoiceReceiptTemplate({
    invoiceLabel: invoice.invoiceLabel,
    summary: `Payment for "${invoice.booking.job.title}" (${invoice.currency} ${invoice.amountGross.toFixed(2)}) is on file. Funds remain in escrow until you approve delivery.`,
    ctaHref,
    ctaLabel: "View payments",
  });

  return sendBrandedEmail(to, content, {
    attachments: [pdfAttachment(filename, pdf)],
  });
}

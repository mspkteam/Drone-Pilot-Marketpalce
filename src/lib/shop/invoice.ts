import { prisma } from "@/lib/db";
import { invoiceLabelForShopOrderId } from "@/lib/shop/invoice-number";
import {
  renderUniformOrderInvoicePdf,
  shopOrderInvoiceIsPayable,
  type UniformOrderInvoiceInput,
} from "@/lib/shop/invoice-pdf";
import { getOrderForUser } from "@/lib/shop/shop";

export async function getPaidShopOrderInvoiceForPilot(
  orderId: string,
  userId: string,
): Promise<
  | { ok: true; filename: string; pdf: Buffer }
  | { ok: false; error: string; status: 400 | 404 }
> {
  const order = await getOrderForUser(orderId, userId);
  if (!order) {
    return { ok: false, error: "Order not found.", status: 404 };
  }
  if (!shopOrderInvoiceIsPayable(order)) {
    return {
      ok: false,
      error: "Invoice is available after the order is paid.",
      status: 400,
    };
  }

  const user = await prisma.user.findUnique({
    where: { id: userId },
    select: {
      email: true,
      pilotProfile: { select: { displayName: true } },
    },
  });

  const input: UniformOrderInvoiceInput = {
    ...order,
    buyerEmail: user?.email ?? null,
    buyerDisplayName: user?.pilotProfile?.displayName ?? null,
  };
  const pdf = await renderUniformOrderInvoicePdf(input);
  return {
    ok: true,
    filename: `${invoiceLabelForShopOrderId(order.id)}.pdf`,
    pdf,
  };
}

export async function getPaidShopOrderInvoiceForAdmin(
  orderId: string,
): Promise<
  | { ok: true; filename: string; pdf: Buffer }
  | { ok: false; error: string; status: 400 | 404 }
> {
  const row = await prisma.uniformOrder.findUnique({
    where: { id: orderId },
    include: {
      items: true,
      user: {
        select: {
          email: true,
          pilotProfile: { select: { displayName: true } },
        },
      },
    },
  });
  if (!row) {
    return { ok: false, error: "Order not found.", status: 404 };
  }

  const order = {
    id: row.id,
    orderNumber: row.orderNumber,
    userId: row.userId,
    status: row.status as UniformOrderInvoiceInput["status"],
    paymentStatus: row.paymentStatus as UniformOrderInvoiceInput["paymentStatus"],
    currency: row.currency,
    subtotal: row.subtotal,
    shippingAmount: row.shippingAmount,
    total: row.total,
    shippingName: row.shippingName,
    shippingLine1: row.shippingLine1,
    shippingLine2: row.shippingLine2,
    shippingCity: row.shippingCity,
    shippingRegion: row.shippingRegion,
    shippingPostal: row.shippingPostal,
    shippingCountry: row.shippingCountry,
    shippingPhone: row.shippingPhone,
    notes: row.notes,
    discountCode: row.discountCode ?? null,
    discountAmount: row.discountAmount ?? 0,
    placedAt: row.placedAt.toISOString(),
    paidAt: row.paidAt?.toISOString() ?? null,
    shippedAt: row.shippedAt?.toISOString() ?? null,
    deliveredAt: row.deliveredAt?.toISOString() ?? null,
    cancelledAt: row.cancelledAt?.toISOString() ?? null,
    items: row.items.map((item) => ({
      id: item.id,
      variantId: item.variantId,
      productName: item.productName,
      variantLabel: item.variantLabel,
      sku: item.sku,
      unitPrice: item.unitPrice,
      quantity: item.quantity,
      lineTotal: item.lineTotal,
    })),
    buyerEmail: row.user.email,
    buyerDisplayName: row.user.pilotProfile?.displayName ?? null,
  } satisfies UniformOrderInvoiceInput;

  if (!shopOrderInvoiceIsPayable(order)) {
    return {
      ok: false,
      error: "Invoice is available after the order is paid.",
      status: 400,
    };
  }

  const pdf = await renderUniformOrderInvoicePdf(order);
  return {
    ok: true,
    filename: `${invoiceLabelForShopOrderId(order.id)}.pdf`,
    pdf,
  };
}

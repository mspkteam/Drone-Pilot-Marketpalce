import { NextResponse } from "next/server";
import { requireClientSession } from "@/lib/auth/require-client";
import { getInvoiceForClientPayment } from "@/lib/payments/payment";
import { renderPaymentInvoicePdf } from "@/lib/payments/invoice-pdf";

type RouteContext = { params: Promise<{ id: string }> };

export async function GET(_request: Request, context: RouteContext) {
  const authResult = await requireClientSession();
  if (!authResult.ok) {
    return NextResponse.json({ error: authResult.error }, { status: authResult.status });
  }

  const { id } = await context.params;
  const invoice = await getInvoiceForClientPayment(authResult.userId, id);
  if (!invoice) {
    return NextResponse.json(
      { error: "Invoice not available for this payment." },
      { status: 404 },
    );
  }

  const pdf = await renderPaymentInvoicePdf(invoice);
  const filename = `${invoice.invoiceLabel}.pdf`;

  return new NextResponse(new Uint8Array(pdf), {
    status: 200,
    headers: {
      "Content-Type": "application/pdf",
      "Content-Disposition": `attachment; filename="${filename}"`,
      "Cache-Control": "private, no-store",
    },
  });
}

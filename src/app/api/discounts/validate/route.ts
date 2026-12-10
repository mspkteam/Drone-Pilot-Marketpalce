import { NextResponse } from "next/server";
import { auth } from "@/auth";
import {
  computeDiscountUsd,
  lookupDiscountCode,
  parseDiscountScope,
} from "@/lib/discounts/codes";

/** Authenticated preview of an admin promo code for a purchase scope. */
export async function POST(request: Request) {
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json({ error: "Unauthorized." }, { status: 401 });
  }

  try {
    const body = (await request.json()) as {
      code?: string;
      scope?: string;
      amountUsd?: number;
      productIds?: string[];
    };
    const scope = parseDiscountScope(body.scope);
    if (!scope) {
      return NextResponse.json({ error: "Invalid discount scope." }, { status: 400 });
    }
    if (!body.code?.trim()) {
      return NextResponse.json({ error: "Enter a discount code." }, { status: 400 });
    }

    const result = await lookupDiscountCode(body.code, scope, {
      productIds: Array.isArray(body.productIds) ? body.productIds : [],
    });
    if (!result.ok) {
      return NextResponse.json({ error: result.error }, { status: result.status });
    }

    const amountUsd =
      typeof body.amountUsd === "number" && Number.isFinite(body.amountUsd)
        ? Math.max(0, body.amountUsd)
        : null;
    const discountUsd =
      amountUsd != null
        ? computeDiscountUsd(result.discount, amountUsd)
        : null;

    return NextResponse.json({
      code: result.discount.code,
      discountType: result.discount.discountType,
      percentOff: result.discount.percentOff,
      amountOffUsd: result.discount.amountOffUsd,
      appliesTo: result.discount.appliesTo,
      discountUsd,
      dueUsd:
        amountUsd != null && discountUsd != null
          ? Math.max(0, Math.round((amountUsd - discountUsd) * 100) / 100)
          : null,
    });
  } catch {
    return NextResponse.json({ error: "Invalid request body." }, { status: 400 });
  }
}

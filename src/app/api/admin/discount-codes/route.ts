import { NextResponse } from "next/server";
import {
  createDiscountCode,
  listDiscountCodes,
} from "@/lib/admin/discount-codes";
import { requireAdminPermission } from "@/lib/auth/require-admin-permission";
import type { DiscountCodeCreateInput } from "@/types/discount-codes";

export const runtime = "nodejs";

export async function GET() {
  const authResult = await requireAdminPermission("discountCodes", "view");
  if (!authResult.ok) {
    return NextResponse.json(
      { error: authResult.error },
      { status: authResult.status },
    );
  }

  const codes = await listDiscountCodes();
  return NextResponse.json({ codes });
}

export async function POST(request: Request) {
  const authResult = await requireAdminPermission("discountCodes", "create");
  if (!authResult.ok) {
    return NextResponse.json(
      { error: authResult.error },
      { status: authResult.status },
    );
  }

  try {
    const body = (await request.json()) as DiscountCodeCreateInput;
    const result = await createDiscountCode(body, authResult.userId);
    if (!result.ok) {
      return NextResponse.json(
        { error: result.error },
        { status: result.status },
      );
    }
    return NextResponse.json({ code: result.code }, { status: 201 });
  } catch {
    return NextResponse.json(
      { error: "Failed to create discount code." },
      { status: 500 },
    );
  }
}

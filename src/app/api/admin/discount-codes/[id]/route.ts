import { NextResponse } from "next/server";
import {
  deleteDiscountCode,
  updateDiscountCode,
} from "@/lib/admin/discount-codes";
import { requireAdminPermission } from "@/lib/auth/require-admin-permission";
import type { DiscountCodeUpdateInput } from "@/types/discount-codes";

export const runtime = "nodejs";

type RouteParams = { params: Promise<{ id: string }> };

export async function PATCH(request: Request, { params }: RouteParams) {
  const authResult = await requireAdminPermission("discountCodes", "edit");
  if (!authResult.ok) {
    return NextResponse.json(
      { error: authResult.error },
      { status: authResult.status },
    );
  }

  const { id } = await params;
  try {
    const body = (await request.json()) as DiscountCodeUpdateInput;
    const result = await updateDiscountCode(id, body);
    if (!result.ok) {
      return NextResponse.json(
        { error: result.error },
        { status: result.status },
      );
    }
    return NextResponse.json({ code: result.code });
  } catch {
    return NextResponse.json(
      { error: "Failed to update discount code." },
      { status: 500 },
    );
  }
}

export async function DELETE(_request: Request, { params }: RouteParams) {
  const authResult = await requireAdminPermission("discountCodes", "delete");
  if (!authResult.ok) {
    return NextResponse.json(
      { error: authResult.error },
      { status: authResult.status },
    );
  }

  const { id } = await params;
  const result = await deleteDiscountCode(id);
  if (!result.ok) {
    return NextResponse.json(
      { error: result.error },
      { status: result.status },
    );
  }
  return NextResponse.json({ ok: true });
}

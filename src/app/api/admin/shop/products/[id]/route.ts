import { NextResponse } from "next/server";
import { requireAdminPermission } from "@/lib/auth/require-admin-permission";
import { deleteProduct, updateProduct } from "@/lib/shop/shop";

type RouteContext = { params: Promise<{ id: string }> };

async function requireShopProductEditor() {
  const createAuth = await requireAdminPermission("shop", "create");
  if (createAuth.ok) return createAuth;
  return requireAdminPermission("shop", "manageInventory");
}

export async function PATCH(request: Request, context: RouteContext) {
  const authResult = await requireShopProductEditor();
  if (!authResult.ok) {
    return NextResponse.json(
      { error: authResult.error },
      { status: authResult.status },
    );
  }

  const { id } = await context.params;
  const body = await request.json();
  const result = await updateProduct(id, {
    name: body.name,
    description: body.description,
    imageUrl: body.imageUrl,
    imageUrls: Array.isArray(body.imageUrls) ? body.imageUrls : undefined,
    sortOrder: body.sortOrder,
    isActive: body.isActive,
    category: body.category ?? null,
    isDigital: body.isDigital,
    lowStockThreshold:
      typeof body.stockThreshold === "number"
        ? body.stockThreshold
        : typeof body.lowStockThreshold === "number"
          ? body.lowStockThreshold
          : undefined,
    minTierCode: body.minTierCode ?? null,
    exactTierCode: body.exactTierCode ?? null,
    requiredWingCode: body.requiredWingCode ?? null,
    price: body.price,
    stockQuantity: body.stockQuantity,
    sku: body.sku,
    variants: Array.isArray(body.variants) ? body.variants : undefined,
  });

  if (!result.ok) {
    return NextResponse.json(
      { error: result.error },
      { status: result.status ?? 400 },
    );
  }

  return NextResponse.json({ product: result.product });
}

export async function DELETE(_request: Request, context: RouteContext) {
  const authResult = await requireShopProductEditor();
  if (!authResult.ok) {
    return NextResponse.json(
      { error: authResult.error },
      { status: authResult.status },
    );
  }

  const { id } = await context.params;
  const result = await deleteProduct(id);
  if (!result.ok) {
    return NextResponse.json(
      { error: result.error },
      { status: result.status },
    );
  }

  return NextResponse.json({
    ok: true,
    mode: result.mode,
    message:
      result.mode === "hard"
        ? "Product deleted."
        : "Product moved to draft and hidden from the pilot shop (orders still reference it).",
  });
}

import "server-only";

import { prisma } from "@/lib/db";
import {
  DISCOUNT_SCOPES,
  type DiscountCodeCreateInput,
  type DiscountCodeDto,
  type DiscountCodeUpdateInput,
  type DiscountScope,
  type DiscountType,
} from "@/types/discount-codes";

function parseScopes(json: string): DiscountScope[] {
  try {
    const parsed = JSON.parse(json) as unknown;
    if (!Array.isArray(parsed)) return ["all"];
    const scopes = parsed.filter(
      (item): item is DiscountScope =>
        typeof item === "string" &&
        (DISCOUNT_SCOPES as readonly string[]).includes(item),
    );
    return scopes.length > 0 ? scopes : ["all"];
  } catch {
    return ["all"];
  }
}

function parseProductIds(json: string | null | undefined): string[] {
  if (!json?.trim()) return [];
  try {
    const parsed = JSON.parse(json) as unknown;
    if (!Array.isArray(parsed)) return [];
    return parsed.filter((item): item is string => typeof item === "string");
  } catch {
    return [];
  }
}

function mapRow(row: {
  id: string;
  code: string;
  label: string | null;
  note: string | null;
  discountType: string;
  percentOff: number | null;
  amountOffUsd: number | null;
  appliesToJson: string;
  productIdsJson: string | null;
  maxRedemptions: number | null;
  redemptionCount: number;
  startsAt: Date | null;
  endsAt: Date | null;
  active: boolean;
  createdAt: Date;
  updatedAt: Date;
}): DiscountCodeDto {
  return {
    id: row.id,
    code: row.code,
    label: row.label,
    note: row.note,
    discountType: row.discountType === "fixed" ? "fixed" : "percent",
    percentOff: row.percentOff,
    amountOffUsd: row.amountOffUsd,
    appliesTo: parseScopes(row.appliesToJson),
    productIds: parseProductIds(row.productIdsJson),
    maxRedemptions: row.maxRedemptions,
    redemptionCount: row.redemptionCount,
    startsAt: row.startsAt?.toISOString() ?? null,
    endsAt: row.endsAt?.toISOString() ?? null,
    active: row.active,
    createdAt: row.createdAt.toISOString(),
    updatedAt: row.updatedAt.toISOString(),
  };
}

function normalizeCode(code: string): string {
  return code.trim().toUpperCase().replace(/\s+/g, "-");
}

function validateInput(input: DiscountCodeCreateInput): string | null {
  const code = normalizeCode(input.code ?? "");
  if (!code || code.length < 3) {
    return "Code must be at least 3 characters.";
  }
  if (!/^[A-Z0-9][A-Z0-9_-]*$/.test(code)) {
    return "Code may only use letters, numbers, hyphens, and underscores.";
  }
  if (!input.appliesTo?.length) {
    return "Select at least one applies-to scope.";
  }
  for (const scope of input.appliesTo) {
    if (!(DISCOUNT_SCOPES as readonly string[]).includes(scope)) {
      return `Invalid scope: ${scope}`;
    }
  }
  const type: DiscountType =
    input.discountType === "fixed" ? "fixed" : "percent";
  if (type === "percent") {
    const pct = Number(input.percentOff);
    if (!Number.isFinite(pct) || pct <= 0 || pct > 100) {
      return "Percent off must be between 1 and 100.";
    }
  } else {
    const amount = Number(input.amountOffUsd);
    if (!Number.isFinite(amount) || amount <= 0) {
      return "Fixed amount must be greater than 0.";
    }
  }
  if (
    input.maxRedemptions != null &&
    (!Number.isInteger(input.maxRedemptions) || input.maxRedemptions < 1)
  ) {
    return "Max redemptions must be a positive whole number (or empty).";
  }
  return null;
}

function toDbPayload(input: DiscountCodeCreateInput) {
  const type: DiscountType =
    input.discountType === "fixed" ? "fixed" : "percent";
  const scopes = input.appliesTo.includes("all")
    ? (["all"] as DiscountScope[])
    : input.appliesTo;
  return {
    code: normalizeCode(input.code),
    label: input.label?.trim() || null,
    note: input.note?.trim() || null,
    discountType: type,
    percentOff: type === "percent" ? Number(input.percentOff) : null,
    amountOffUsd: type === "fixed" ? Number(input.amountOffUsd) : null,
    appliesToJson: JSON.stringify(scopes),
    productIdsJson:
      scopes.includes("shop") && (input.productIds?.length ?? 0) > 0
        ? JSON.stringify(input.productIds)
        : null,
    maxRedemptions: input.maxRedemptions ?? null,
    startsAt: input.startsAt ? new Date(input.startsAt) : null,
    endsAt: input.endsAt ? new Date(input.endsAt) : null,
    active: input.active !== false,
  };
}

export async function listDiscountCodes(): Promise<DiscountCodeDto[]> {
  const rows = await prisma.discountCode.findMany({
    orderBy: [{ active: "desc" }, { createdAt: "desc" }],
  });
  return rows.map(mapRow);
}

export async function createDiscountCode(
  input: DiscountCodeCreateInput,
  createdByUserId?: string,
): Promise<
  { ok: true; code: DiscountCodeDto } | { ok: false; error: string; status: number }
> {
  const error = validateInput(input);
  if (error) return { ok: false, error, status: 400 };

  const data = toDbPayload(input);
  const existing = await prisma.discountCode.findUnique({
    where: { code: data.code },
    select: { id: true },
  });
  if (existing) {
    return { ok: false, error: "That code already exists.", status: 409 };
  }

  const row = await prisma.discountCode.create({
    data: {
      ...data,
      createdByUserId: createdByUserId ?? null,
    },
  });
  return { ok: true, code: mapRow(row) };
}

export async function updateDiscountCode(
  id: string,
  input: DiscountCodeUpdateInput,
): Promise<
  { ok: true; code: DiscountCodeDto } | { ok: false; error: string; status: number }
> {
  const current = await prisma.discountCode.findUnique({ where: { id } });
  if (!current) {
    return { ok: false, error: "Discount code not found.", status: 404 };
  }

  const merged: DiscountCodeCreateInput = {
    code: input.code ?? current.code,
    label: input.label !== undefined ? input.label : current.label,
    note: input.note !== undefined ? input.note : current.note,
    discountType:
      input.discountType ??
      (current.discountType === "fixed" ? "fixed" : "percent"),
    percentOff:
      input.percentOff !== undefined ? input.percentOff : current.percentOff,
    amountOffUsd:
      input.amountOffUsd !== undefined
        ? input.amountOffUsd
        : current.amountOffUsd,
    appliesTo:
      input.appliesTo ?? parseScopes(current.appliesToJson),
    productIds:
      input.productIds !== undefined
        ? input.productIds
        : parseProductIds(current.productIdsJson),
    maxRedemptions:
      input.maxRedemptions !== undefined
        ? input.maxRedemptions
        : current.maxRedemptions,
    startsAt:
      input.startsAt !== undefined
        ? input.startsAt
        : (current.startsAt?.toISOString() ?? null),
    endsAt:
      input.endsAt !== undefined
        ? input.endsAt
        : (current.endsAt?.toISOString() ?? null),
    active: input.active !== undefined ? input.active : current.active,
  };

  const error = validateInput(merged);
  if (error) return { ok: false, error, status: 400 };

  const data = toDbPayload(merged);
  if (data.code !== current.code) {
    const clash = await prisma.discountCode.findUnique({
      where: { code: data.code },
      select: { id: true },
    });
    if (clash) {
      return { ok: false, error: "That code already exists.", status: 409 };
    }
  }

  const row = await prisma.discountCode.update({
    where: { id },
    data,
  });
  return { ok: true, code: mapRow(row) };
}

export async function deleteDiscountCode(
  id: string,
): Promise<{ ok: true } | { ok: false; error: string; status: number }> {
  const current = await prisma.discountCode.findUnique({
    where: { id },
    select: { id: true },
  });
  if (!current) {
    return { ok: false, error: "Discount code not found.", status: 404 };
  }
  await prisma.discountCode.delete({ where: { id } });
  return { ok: true };
}

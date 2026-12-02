import { NextResponse } from "next/server";
import { requireAdminSession } from "@/lib/auth/require-admin";
import {
  confirmAdmin2faEnroll,
  disableAdmin2fa,
  getAdmin2faStatus,
  startAdmin2faEnroll,
} from "@/lib/auth/admin-2fa";

/** GET current admin 2FA status. */
export async function GET() {
  const authResult = await requireAdminSession();
  if (!authResult.ok) {
    return NextResponse.json(
      { error: authResult.error },
      { status: authResult.status },
    );
  }
  const status = await getAdmin2faStatus(authResult.userId);
  if (!status) {
    return NextResponse.json({ error: "Not found." }, { status: 404 });
  }
  return NextResponse.json({ status });
}

/**
 * POST actions:
 * - { action: "start" } → begin enroll (QR + secret)
 * - { action: "confirm", token } → enable 2FA, return backup codes once
 * - { action: "disable", token } → disable with TOTP or backup code
 */
export async function POST(request: Request) {
  const authResult = await requireAdminSession();
  if (!authResult.ok) {
    return NextResponse.json(
      { error: authResult.error },
      { status: authResult.status },
    );
  }

  const body = (await request.json().catch(() => null)) as {
    action?: string;
    token?: string;
  } | null;
  const action = body?.action?.trim();

  if (action === "start") {
    const result = await startAdmin2faEnroll(authResult.userId);
    if (!result.ok) {
      return NextResponse.json(
        { error: result.error },
        { status: result.status },
      );
    }
    return NextResponse.json({
      secret: result.secret,
      uri: result.uri,
      qrDataUrl: result.qrDataUrl,
    });
  }

  if (action === "confirm") {
    const token = body?.token?.trim() ?? "";
    const result = await confirmAdmin2faEnroll(authResult.userId, token);
    if (!result.ok) {
      return NextResponse.json(
        { error: result.error },
        { status: result.status },
      );
    }
    return NextResponse.json({ backupCodes: result.backupCodes });
  }

  if (action === "disable") {
    const token = body?.token?.trim() ?? "";
    const result = await disableAdmin2fa(authResult.userId, token);
    if (!result.ok) {
      return NextResponse.json(
        { error: result.error },
        { status: result.status },
      );
    }
    return NextResponse.json({ ok: true });
  }

  return NextResponse.json(
    { error: "action must be start, confirm, or disable." },
    { status: 400 },
  );
}

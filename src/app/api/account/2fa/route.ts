import { NextResponse } from "next/server";
import { auth } from "@/auth";
import {
  confirmUser2faEnroll,
  disableUser2fa,
  getUser2faStatus,
  startUser2faEnroll,
} from "@/lib/auth/user-2fa";

/** GET 2FA status for the signed-in client, pilot, or admin. */
export async function GET() {
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json({ error: "Authentication required." }, { status: 401 });
  }
  const status = await getUser2faStatus(session.user.id);
  if (!status) {
    return NextResponse.json({ error: "Not found." }, { status: 404 });
  }
  return NextResponse.json({ status });
}

/**
 * POST actions: start | confirm | disable
 * Same enroll flow as admin security, for clients and pilots too.
 */
export async function POST(request: Request) {
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json({ error: "Authentication required." }, { status: 401 });
  }

  const body = (await request.json().catch(() => null)) as {
    action?: string;
    token?: string;
  } | null;
  const action = body?.action?.trim();
  const userId = session.user.id;

  if (action === "start") {
    const result = await startUser2faEnroll(userId);
    if (!result.ok) {
      return NextResponse.json({ error: result.error }, { status: result.status });
    }
    return NextResponse.json({
      secret: result.secret,
      uri: result.uri,
      qrDataUrl: result.qrDataUrl,
    });
  }

  if (action === "confirm") {
    const result = await confirmUser2faEnroll(userId, body?.token?.trim() ?? "");
    if (!result.ok) {
      return NextResponse.json({ error: result.error }, { status: result.status });
    }
    return NextResponse.json({ backupCodes: result.backupCodes });
  }

  if (action === "disable") {
    const result = await disableUser2fa(userId, body?.token?.trim() ?? "");
    if (!result.ok) {
      return NextResponse.json({ error: result.error }, { status: result.status });
    }
    return NextResponse.json({ ok: true });
  }

  return NextResponse.json(
    { error: "action must be start, confirm, or disable." },
    { status: 400 },
  );
}

import { NextResponse } from "next/server";
import { requirePilotSession } from "@/lib/auth/require-pilot";
import { createVerificationUpload } from "@/lib/verification/chunked-upload";

export const runtime = "nodejs";

/** POST /api/pilot/verifications/uploads — start a chunked verification upload. */
export async function POST(request: Request) {
  const authResult = await requirePilotSession();
  if (!authResult.ok) {
    return NextResponse.json(
      { error: authResult.error },
      { status: authResult.status },
    );
  }

  try {
    const body = (await request.json()) as {
      mimeType?: unknown;
      byteSize?: unknown;
      originalFileName?: unknown;
    };

    const mimeType = typeof body.mimeType === "string" ? body.mimeType : "";
    const byteSize = typeof body.byteSize === "number" ? body.byteSize : Number.NaN;
    const originalFileName =
      typeof body.originalFileName === "string" ? body.originalFileName : "document";

    const result = await createVerificationUpload(authResult.userId, {
      mimeType,
      byteSize,
      originalFileName,
    });

    if (!result.ok) {
      return NextResponse.json({ error: result.error }, { status: result.status });
    }

    return NextResponse.json(result.plan, { status: 201 });
  } catch {
    return NextResponse.json({ error: "Invalid request." }, { status: 400 });
  }
}

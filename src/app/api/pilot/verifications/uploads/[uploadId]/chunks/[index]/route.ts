import { NextResponse } from "next/server";
import { requirePilotSession } from "@/lib/auth/require-pilot";
import {
  VERIFICATION_UPLOAD_CHUNK_BYTES,
  writeVerificationUploadChunk,
} from "@/lib/verification/chunked-upload";

export const runtime = "nodejs";

type RouteContext = {
  params: Promise<{ uploadId: string; index: string }>;
};

/** PUT /api/pilot/verifications/uploads/[uploadId]/chunks/[index] */
export async function PUT(request: Request, context: RouteContext) {
  const authResult = await requirePilotSession();
  if (!authResult.ok) {
    return NextResponse.json(
      { error: authResult.error },
      { status: authResult.status },
    );
  }

  const { uploadId, index: indexRaw } = await context.params;
  if (!/^\d+$/.test(indexRaw)) {
    return NextResponse.json({ error: "Invalid upload chunk." }, { status: 400 });
  }

  const contentLength = Number(request.headers.get("content-length") ?? "");
  if (
    Number.isFinite(contentLength) &&
    contentLength > VERIFICATION_UPLOAD_CHUNK_BYTES
  ) {
    return NextResponse.json({ error: "Upload chunk is too large." }, { status: 413 });
  }

  try {
    const chunk = Buffer.from(await request.arrayBuffer());
    if (chunk.length > VERIFICATION_UPLOAD_CHUNK_BYTES) {
      return NextResponse.json(
        { error: "Upload chunk is too large." },
        { status: 413 },
      );
    }

    const result = await writeVerificationUploadChunk(
      authResult.userId,
      uploadId,
      Number(indexRaw),
      chunk,
    );

    if (!result.ok) {
      return NextResponse.json({ error: result.error }, { status: result.status });
    }

    return NextResponse.json({ ok: true });
  } catch {
    return NextResponse.json({ error: "Upload failed." }, { status: 400 });
  }
}

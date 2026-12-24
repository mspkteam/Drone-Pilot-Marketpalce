import { NextResponse } from "next/server";
import {
  SUPPORT_UPLOAD_CHUNK_BYTES,
  writeSupportUploadChunk,
} from "@/lib/support/chunked-upload";

export const runtime = "nodejs";

type RouteContext = {
  params: Promise<{ uploadId: string; index: string }>;
};

/** PUT /api/support/uploads/[uploadId]/chunks/[index] */
export async function PUT(request: Request, context: RouteContext) {
  const { uploadId, index: indexRaw } = await context.params;
  if (!/^\d+$/.test(indexRaw)) {
    return NextResponse.json({ error: "Invalid upload chunk." }, { status: 400 });
  }

  const uploadToken =
    request.headers.get("x-support-upload-token")?.trim() ?? "";
  if (!uploadToken) {
    return NextResponse.json({ error: "Upload not allowed." }, { status: 403 });
  }

  const contentLength = Number(request.headers.get("content-length") ?? "");
  if (
    Number.isFinite(contentLength) &&
    contentLength > SUPPORT_UPLOAD_CHUNK_BYTES
  ) {
    return NextResponse.json(
      { error: "Upload chunk is too large." },
      { status: 413 },
    );
  }

  try {
    const chunk = Buffer.from(await request.arrayBuffer());
    if (chunk.length > SUPPORT_UPLOAD_CHUNK_BYTES) {
      return NextResponse.json(
        { error: "Upload chunk is too large." },
        { status: 413 },
      );
    }

    const result = await writeSupportUploadChunk(
      uploadId,
      uploadToken,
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

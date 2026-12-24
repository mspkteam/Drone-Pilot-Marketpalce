import { NextResponse } from "next/server";
import { createSupportUpload } from "@/lib/support/chunked-upload";

export const runtime = "nodejs";

/** POST /api/support/uploads — start a chunked support attachment upload. */
export async function POST(request: Request) {
  try {
    const body = (await request.json()) as {
      mimeType?: unknown;
      byteSize?: unknown;
      originalFileName?: unknown;
    };

    const mimeType = typeof body.mimeType === "string" ? body.mimeType : "";
    const byteSize =
      typeof body.byteSize === "number" ? body.byteSize : Number.NaN;
    const originalFileName =
      typeof body.originalFileName === "string"
        ? body.originalFileName
        : "attachment";

    const result = await createSupportUpload({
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

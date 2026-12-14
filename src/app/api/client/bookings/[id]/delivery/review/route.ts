import { NextResponse } from "next/server";
import { requireClientSession } from "@/lib/auth/require-client";
import { reviewDelivery } from "@/lib/deliveries/delivery";
import { getClientProfileByUserId } from "@/lib/client/profile";

type RouteContext = { params: Promise<{ id: string }> };

async function readReferenceFiles(formData: FormData) {
  const files: Array<{
    buffer: Buffer;
    mimeType: string;
    originalFileName: string;
  }> = [];

  for (const [key, value] of formData.entries()) {
    if (key !== "file" && key !== "files" && !key.startsWith("file")) continue;
    if (typeof value === "string") continue;
    const file = value as File;
    if (!file.size) continue;
    const buffer = Buffer.from(await file.arrayBuffer());
    files.push({
      buffer,
      mimeType: file.type || "application/octet-stream",
      originalFileName: file.name || "reference",
    });
  }

  return files;
}

export async function POST(request: Request, context: RouteContext) {
  const authResult = await requireClientSession();
  if (!authResult.ok) {
    return NextResponse.json(
      { error: authResult.error },
      { status: authResult.status },
    );
  }

  const profile = await getClientProfileByUserId(authResult.userId);
  if (!profile) {
    return NextResponse.json({ error: "Client profile not found." }, { status: 404 });
  }

  const { id: bookingId } = await context.params;
  const contentType = request.headers.get("content-type") ?? "";

  try {
    let decision: "approve" | "reject" = "approve";
    let feedback: string | undefined;
    let referenceFiles:
      | Array<{
          buffer: Buffer;
          mimeType: string;
          originalFileName: string;
        }>
      | undefined;

    if (contentType.includes("multipart/form-data")) {
      const formData = await request.formData();
      decision = formData.get("decision") === "reject" ? "reject" : "approve";
      const feedbackValue = formData.get("feedback");
      feedback =
        typeof feedbackValue === "string" ? feedbackValue : undefined;
      referenceFiles = await readReferenceFiles(formData);
    } else {
      const body = await request.json();
      decision = body.decision === "reject" ? "reject" : "approve";
      feedback = typeof body.feedback === "string" ? body.feedback : undefined;
    }

    const result = await reviewDelivery(bookingId, profile.id, {
      decision,
      feedback,
      referenceFiles,
    });

    if (!result.ok) {
      return NextResponse.json({ error: result.error }, { status: result.status });
    }

    return NextResponse.json({ delivery: result.delivery });
  } catch {
    return NextResponse.json({ error: "Invalid request body." }, { status: 400 });
  }
}

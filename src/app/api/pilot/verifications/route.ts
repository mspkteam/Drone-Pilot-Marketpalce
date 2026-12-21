import { NextResponse } from "next/server";
import { requirePilotSession } from "@/lib/auth/require-pilot";
import {
  ensurePilotDraftProfile,
  getPilotProfileByUserId,
} from "@/lib/pilot/profile";
import {
  assembleVerificationUpload,
  deleteVerificationUpload,
} from "@/lib/verification/chunked-upload";
import {
  listVerificationsForPilot,
  parseVerificationMultipart,
  submitVerificationWithFile,
  submitVerificationWithUrl,
  validateVerificationUrlInput,
} from "@/lib/verification/verification";
import { VERIFICATION_TYPES, type VerificationType } from "@/types/verification";

export const runtime = "nodejs";

export async function GET() {
  const authResult = await requirePilotSession();
  if (!authResult.ok) {
    return NextResponse.json(
      { error: authResult.error },
      { status: authResult.status },
    );
  }

  const profile = await getPilotProfileByUserId(authResult.userId);
  if (!profile) {
    return NextResponse.json({ verifications: [] });
  }

  const verifications = await listVerificationsForPilot(profile.id);
  return NextResponse.json({ verifications });
}

export async function POST(request: Request) {
  const authResult = await requirePilotSession();
  if (!authResult.ok) {
    return NextResponse.json(
      { error: authResult.error },
      { status: authResult.status },
    );
  }

  const profile = await ensurePilotDraftProfile(authResult.userId);

  try {
    const contentType = request.headers.get("content-type") ?? "";

    if (contentType.includes("multipart/form-data")) {
      const formData = await request.formData();
      const parsed = parseVerificationMultipart(formData);

      if (!parsed.type || !VERIFICATION_TYPES.includes(parsed.type as VerificationType)) {
        return NextResponse.json(
          { error: "Valid verification type is required." },
          { status: 400 },
        );
      }

      const type = parsed.type as VerificationType;

      if (parsed.file) {
        const buffer = Buffer.from(await parsed.file.arrayBuffer());
        const result = await submitVerificationWithFile(profile.id, {
          type,
          notes: parsed.notes,
          buffer,
          mimeType: parsed.file.type || "application/octet-stream",
          originalFileName: parsed.file.name || "document",
        });

        if (!result.ok) {
          return NextResponse.json(
            { error: result.error },
            { status: result.status },
          );
        }

        return NextResponse.json(
          { verification: result.verification },
          { status: 201 },
        );
      }

      if (parsed.documentUrl) {
        const validated = validateVerificationUrlInput({
          type: parsed.type,
          documentUrl: parsed.documentUrl,
          notes: parsed.notes,
        });
        if (!validated.ok) {
          return NextResponse.json({ error: validated.error }, { status: 400 });
        }

        const result = await submitVerificationWithUrl(profile.id, {
          type: validated.type,
          documentUrl: validated.documentUrl,
          notes: validated.notes,
        });

        if (!result.ok) {
          return NextResponse.json(
            { error: result.error },
            { status: result.status },
          );
        }

        return NextResponse.json(
          { verification: result.verification },
          { status: 201 },
        );
      }

      return NextResponse.json(
        { error: "Upload a document file or provide a document link." },
        { status: 400 },
      );
    }

    const body = (await request.json()) as {
      type?: unknown;
      notes?: unknown;
      uploadId?: unknown;
      documentUrl?: unknown;
    };

    const uploadId =
      typeof body.uploadId === "string" ? body.uploadId.trim() : "";
    if (uploadId) {
      if (
        typeof body.type !== "string" ||
        !VERIFICATION_TYPES.includes(body.type as VerificationType)
      ) {
        return NextResponse.json(
          { error: "Valid verification type is required." },
          { status: 400 },
        );
      }

      const notes =
        typeof body.notes === "string" ? body.notes.trim() || null : null;
      const assembled = await assembleVerificationUpload(
        authResult.userId,
        uploadId,
      );
      if (!assembled.ok) {
        return NextResponse.json(
          { error: assembled.error },
          { status: assembled.status },
        );
      }

      try {
        const result = await submitVerificationWithFile(profile.id, {
          type: body.type as VerificationType,
          notes,
          buffer: assembled.buffer,
          mimeType: assembled.mimeType,
          originalFileName: assembled.originalFileName,
        });

        if (!result.ok) {
          return NextResponse.json(
            { error: result.error },
            { status: result.status },
          );
        }

        return NextResponse.json(
          { verification: result.verification },
          { status: 201 },
        );
      } finally {
        await deleteVerificationUpload(
          authResult.userId,
          uploadId,
          assembled.chunkCount,
        );
      }
    }

    const validated = validateVerificationUrlInput({
      type: typeof body.type === "string" ? body.type : undefined,
      documentUrl:
        typeof body.documentUrl === "string" ? body.documentUrl : undefined,
      notes: typeof body.notes === "string" ? body.notes : null,
    });
    if (!validated.ok) {
      return NextResponse.json({ error: validated.error }, { status: 400 });
    }

    const result = await submitVerificationWithUrl(profile.id, {
      type: validated.type,
      documentUrl: validated.documentUrl,
      notes: validated.notes,
    });

    if (!result.ok) {
      return NextResponse.json(
        { error: result.error },
        { status: result.status },
      );
    }

    return NextResponse.json(
      { verification: result.verification },
      { status: 201 },
    );
  } catch {
    return NextResponse.json({ error: "Invalid request." }, { status: 400 });
  }
}

import type { VerificationDto } from "@/types/verification";

async function readJson(res: Response): Promise<{ error?: string } & Record<string, unknown>> {
  try {
    return (await res.json()) as { error?: string } & Record<string, unknown>;
  } catch {
    return {};
  }
}

/**
 * Upload a verification file in chunks so production hosts are not blocked by
 * the ~4.5 MB serverless request body limit.
 */
export async function submitPilotVerificationFile(input: {
  type: string;
  notes?: string | null;
  file: File;
}): Promise<
  | { ok: true; verification: VerificationDto }
  | { ok: false; error: string }
> {
  try {
    const startRes = await fetch("/api/pilot/verifications/uploads", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        mimeType: input.file.type || "application/octet-stream",
        byteSize: input.file.size,
        originalFileName: input.file.name || "document",
      }),
    });
    const startData = await readJson(startRes);
    if (!startRes.ok) {
      return {
        ok: false,
        error:
          typeof startData.error === "string"
            ? startData.error
            : "Upload failed.",
      };
    }

    const uploadId =
      typeof startData.uploadId === "string" ? startData.uploadId : "";
    const chunkSize =
      typeof startData.chunkSize === "number" ? startData.chunkSize : 0;
    const chunkCount =
      typeof startData.chunkCount === "number" ? startData.chunkCount : 0;
    if (!uploadId || chunkSize <= 0 || chunkCount <= 0) {
      return { ok: false, error: "Upload failed." };
    }

    for (let index = 0; index < chunkCount; index += 1) {
      const start = index * chunkSize;
      const chunk = input.file.slice(start, start + chunkSize);
      const chunkRes = await fetch(
        `/api/pilot/verifications/uploads/${uploadId}/chunks/${index}`,
        {
          method: "PUT",
          headers: { "Content-Type": "application/octet-stream" },
          body: chunk,
        },
      );
      if (!chunkRes.ok) {
        const chunkData = await readJson(chunkRes);
        return {
          ok: false,
          error:
            typeof chunkData.error === "string"
              ? chunkData.error
              : "Upload failed.",
        };
      }
    }

    const completeRes = await fetch("/api/pilot/verifications", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        type: input.type,
        notes: input.notes ?? null,
        uploadId,
      }),
    });
    const completeData = await readJson(completeRes);
    if (!completeRes.ok) {
      return {
        ok: false,
        error:
          typeof completeData.error === "string"
            ? completeData.error
            : "Upload failed.",
      };
    }

    return {
      ok: true,
      verification: completeData.verification as VerificationDto,
    };
  } catch {
    return { ok: false, error: "Upload failed." };
  }
}

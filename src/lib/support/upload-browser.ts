export type SupportUploadTicket = {
  uploadId: string;
  uploadToken: string;
};

async function readJson(
  res: Response,
): Promise<{ error?: string } & Record<string, unknown>> {
  try {
    return (await res.json()) as { error?: string } & Record<string, unknown>;
  } catch {
    return {};
  }
}

/** Upload one support file in chunks so production hosts accept the 10 MB limit. */
export async function uploadSupportFile(
  file: File,
): Promise<
  { ok: true; ticket: SupportUploadTicket } | { ok: false; error: string }
> {
  try {
    const startRes = await fetch("/api/support/uploads", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        mimeType: file.type || "application/octet-stream",
        byteSize: file.size,
        originalFileName: file.name || "attachment",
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
    const uploadToken =
      typeof startData.uploadToken === "string" ? startData.uploadToken : "";
    const chunkSize =
      typeof startData.chunkSize === "number" ? startData.chunkSize : 0;
    const chunkCount =
      typeof startData.chunkCount === "number" ? startData.chunkCount : 0;
    if (!uploadId || !uploadToken || chunkSize <= 0 || chunkCount <= 0) {
      return { ok: false, error: "Upload failed." };
    }

    for (let index = 0; index < chunkCount; index += 1) {
      const start = index * chunkSize;
      const chunk = file.slice(start, start + chunkSize);
      const chunkRes = await fetch(
        `/api/support/uploads/${uploadId}/chunks/${index}`,
        {
          method: "PUT",
          headers: {
            "Content-Type": "application/octet-stream",
            "X-Support-Upload-Token": uploadToken,
          },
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

    return { ok: true, ticket: { uploadId, uploadToken } };
  } catch {
    return { ok: false, error: "Upload failed." };
  }
}

export async function uploadSupportFiles(
  files: File[],
): Promise<
  { ok: true; uploads: SupportUploadTicket[] } | { ok: false; error: string }
> {
  const uploads: SupportUploadTicket[] = [];
  for (const file of files) {
    const result = await uploadSupportFile(file);
    if (!result.ok) return result;
    uploads.push(result.ticket);
  }
  return { ok: true, uploads };
}

import { createHash, randomBytes, randomUUID, timingSafeEqual } from "crypto";
import {
  deletePrivateAsset,
  readPrivateAsset,
  writePrivateAsset,
} from "@/lib/storage/private-asset";
import {
  SUPPORT_MAX_BYTES,
} from "@/lib/support/constants";
import { isAllowedSupportMime } from "@/lib/support/storage";

/** Stay under Vercel's ~4.5 MB serverless request body limit. */
export const SUPPORT_UPLOAD_CHUNK_BYTES = 3 * 1024 * 1024;

const FOLDER = "support-uploads";
const UPLOAD_ID_RE =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

export type SupportUploadMeta = {
  mimeType: string;
  byteSize: number;
  originalFileName: string;
  chunkSize: number;
  chunkCount: number;
  tokenHash: string;
  createdAt: string;
};

export type SupportUploadPlan = {
  uploadId: string;
  uploadToken: string;
  chunkSize: number;
  chunkCount: number;
};

export type SupportUploadRef = {
  uploadId: string;
  uploadToken: string;
};

type UploadFailure = { ok: false; error: string; status: 400 | 403 | 404 };

function fail(
  error: string,
  status: UploadFailure["status"] = 400,
): UploadFailure {
  return { ok: false, error, status };
}

export function isSupportUploadId(value: string): boolean {
  return UPLOAD_ID_RE.test(value);
}

export function planSupportUploadChunks(byteSize: number): {
  chunkSize: number;
  chunkCount: number;
} {
  const chunkSize = SUPPORT_UPLOAD_CHUNK_BYTES;
  const chunkCount = Math.max(1, Math.ceil(byteSize / chunkSize));
  return { chunkSize, chunkCount };
}

export function expectedSupportChunkBytes(
  byteSize: number,
  chunkSize: number,
  chunkCount: number,
  index: number,
): number {
  if (index < 0 || index >= chunkCount) return 0;
  if (index < chunkCount - 1) return chunkSize;
  return byteSize - chunkSize * (chunkCount - 1);
}

function hashToken(token: string): string {
  return createHash("sha256").update(token).digest("hex");
}

function tokensMatch(token: string, tokenHash: string): boolean {
  const actual = Buffer.from(hashToken(token), "hex");
  const expected = Buffer.from(tokenHash, "hex");
  return actual.length === expected.length && timingSafeEqual(actual, expected);
}

function metaFileName(uploadId: string): string {
  return `${uploadId}.json`;
}

function chunkFileName(uploadId: string, index: number): string {
  return `${uploadId}_${index}`;
}

async function readMeta(uploadId: string): Promise<SupportUploadMeta | null> {
  try {
    const raw = await readPrivateAsset(FOLDER, metaFileName(uploadId));
    const parsed = JSON.parse(raw.toString("utf8")) as SupportUploadMeta;
    if (
      typeof parsed.mimeType !== "string" ||
      typeof parsed.byteSize !== "number" ||
      typeof parsed.originalFileName !== "string" ||
      typeof parsed.chunkSize !== "number" ||
      typeof parsed.chunkCount !== "number" ||
      typeof parsed.tokenHash !== "string"
    ) {
      return null;
    }
    return parsed;
  } catch {
    return null;
  }
}

export async function deleteSupportUpload(
  uploadId: string,
  chunkCount: number,
): Promise<void> {
  if (!isSupportUploadId(uploadId)) return;
  await deletePrivateAsset(FOLDER, metaFileName(uploadId));
  for (let index = 0; index < chunkCount; index += 1) {
    await deletePrivateAsset(FOLDER, chunkFileName(uploadId, index));
  }
}

export async function createSupportUpload(input: {
  mimeType: string;
  byteSize: number;
  originalFileName: string;
}): Promise<{ ok: true; plan: SupportUploadPlan } | UploadFailure> {
  if (!Number.isInteger(input.byteSize) || input.byteSize <= 0) {
    return fail("File is empty.");
  }
  if (input.byteSize > SUPPORT_MAX_BYTES) {
    return fail(
      `File must be ${SUPPORT_MAX_BYTES / (1024 * 1024)} MB or smaller.`,
    );
  }
  if (!isAllowedSupportMime(input.mimeType)) {
    return fail("Allowed types: JPEG, PNG, WebP, or PDF.");
  }

  const originalFileName =
    input.originalFileName.trim().slice(0, 255) || "attachment";
  const { chunkSize, chunkCount } = planSupportUploadChunks(input.byteSize);
  const uploadId = randomUUID();
  const uploadToken = randomBytes(24).toString("hex");
  const meta: SupportUploadMeta = {
    mimeType: input.mimeType,
    byteSize: input.byteSize,
    originalFileName,
    chunkSize,
    chunkCount,
    tokenHash: hashToken(uploadToken),
    createdAt: new Date().toISOString(),
  };

  await writePrivateAsset({
    folder: FOLDER,
    fileName: metaFileName(uploadId),
    buffer: Buffer.from(JSON.stringify(meta), "utf8"),
    contentType: "application/json",
  });

  return {
    ok: true,
    plan: { uploadId, uploadToken, chunkSize, chunkCount },
  };
}

export async function writeSupportUploadChunk(
  uploadId: string,
  uploadToken: string,
  index: number,
  chunk: Buffer,
): Promise<{ ok: true } | UploadFailure> {
  if (!isSupportUploadId(uploadId)) {
    return fail("Upload not found.", 404);
  }
  if (!Number.isInteger(index) || index < 0) {
    return fail("Invalid upload chunk.");
  }

  const meta = await readMeta(uploadId);
  if (!meta) return fail("Upload not found.", 404);
  if (!tokensMatch(uploadToken, meta.tokenHash)) {
    return fail("Upload not allowed.", 403);
  }
  if (index >= meta.chunkCount) return fail("Invalid upload chunk.");

  const expected = expectedSupportChunkBytes(
    meta.byteSize,
    meta.chunkSize,
    meta.chunkCount,
    index,
  );
  if (chunk.length !== expected) {
    return fail("Upload chunk size did not match.");
  }

  await writePrivateAsset({
    folder: FOLDER,
    fileName: chunkFileName(uploadId, index),
    buffer: chunk,
    contentType: "application/octet-stream",
  });

  return { ok: true };
}

export async function assembleSupportUpload(
  uploadId: string,
  uploadToken: string,
): Promise<
  | {
      ok: true;
      buffer: Buffer;
      mimeType: string;
      originalFileName: string;
      chunkCount: number;
    }
  | UploadFailure
> {
  if (!isSupportUploadId(uploadId)) {
    return fail("Upload not found.", 404);
  }

  const meta = await readMeta(uploadId);
  if (!meta) return fail("Upload not found.", 404);
  if (!tokensMatch(uploadToken, meta.tokenHash)) {
    return fail("Upload not allowed.", 403);
  }

  const parts = await Promise.all(
    Array.from({ length: meta.chunkCount }, async (_, index) => {
      try {
        const part = await readPrivateAsset(FOLDER, chunkFileName(uploadId, index));
        const expected = expectedSupportChunkBytes(
          meta.byteSize,
          meta.chunkSize,
          meta.chunkCount,
          index,
        );
        if (part.length !== expected) return null;
        return part;
      } catch {
        return null;
      }
    }),
  );
  if (parts.some((part) => part === null)) {
    return fail("Upload is incomplete. Try again.");
  }

  const buffer = Buffer.concat(parts as Buffer[]);
  if (buffer.length !== meta.byteSize) {
    return fail("Upload is incomplete. Try again.");
  }

  return {
    ok: true,
    buffer,
    mimeType: meta.mimeType,
    originalFileName: meta.originalFileName,
    chunkCount: meta.chunkCount,
  };
}

export function parseSupportUploadRefs(value: unknown): SupportUploadRef[] | null {
  if (value == null) return [];
  if (!Array.isArray(value)) return null;
  const refs: SupportUploadRef[] = [];
  for (const item of value) {
    if (!item || typeof item !== "object") return null;
    const uploadId =
      "uploadId" in item && typeof item.uploadId === "string"
        ? item.uploadId.trim()
        : "";
    const uploadToken =
      "uploadToken" in item && typeof item.uploadToken === "string"
        ? item.uploadToken.trim()
        : "";
    if (!uploadId || !uploadToken) return null;
    refs.push({ uploadId, uploadToken });
  }
  return refs;
}

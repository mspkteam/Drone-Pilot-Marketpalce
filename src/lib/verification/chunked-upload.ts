import { randomUUID } from "crypto";
import {
  deletePrivateAsset,
  readPrivateAsset,
  writePrivateAsset,
} from "@/lib/storage/private-asset";
import {
  VERIFICATION_MAX_BYTES,
} from "@/lib/verification/constants";
import { isAllowedVerificationMime } from "@/lib/verification/storage";

/** Stay under Vercel's ~4.5 MB serverless request body limit. */
export const VERIFICATION_UPLOAD_CHUNK_BYTES = 3 * 1024 * 1024;

const FOLDER = "verification-uploads";
const UPLOAD_ID_RE =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
const USER_ID_RE = /^[a-zA-Z0-9_-]+$/;

export type VerificationUploadMeta = {
  userId: string;
  mimeType: string;
  byteSize: number;
  originalFileName: string;
  chunkSize: number;
  chunkCount: number;
  createdAt: string;
};

export type VerificationUploadPlan = {
  uploadId: string;
  chunkSize: number;
  chunkCount: number;
};

type UploadFailure = { ok: false; error: string; status: 400 | 403 | 404 };

function fail(
  error: string,
  status: UploadFailure["status"] = 400,
): UploadFailure {
  return { ok: false, error, status };
}

export function isVerificationUploadId(value: string): boolean {
  return UPLOAD_ID_RE.test(value);
}

export function planVerificationUploadChunks(byteSize: number): {
  chunkSize: number;
  chunkCount: number;
} {
  const chunkSize = VERIFICATION_UPLOAD_CHUNK_BYTES;
  const chunkCount = Math.max(1, Math.ceil(byteSize / chunkSize));
  return { chunkSize, chunkCount };
}

export function expectedVerificationChunkBytes(
  byteSize: number,
  chunkSize: number,
  chunkCount: number,
  index: number,
): number {
  if (index < 0 || index >= chunkCount) return 0;
  if (index < chunkCount - 1) return chunkSize;
  return byteSize - chunkSize * (chunkCount - 1);
}

function assertSafeUserId(userId: string): string | null {
  return USER_ID_RE.test(userId) ? userId : null;
}

function metaFileName(userId: string, uploadId: string): string {
  return `${userId}_${uploadId}.json`;
}

function chunkFileName(userId: string, uploadId: string, index: number): string {
  return `${userId}_${uploadId}_${index}`;
}

async function readMeta(
  userId: string,
  uploadId: string,
): Promise<VerificationUploadMeta | null> {
  try {
    const raw = await readPrivateAsset(FOLDER, metaFileName(userId, uploadId));
    const parsed = JSON.parse(raw.toString("utf8")) as VerificationUploadMeta;
    if (
      parsed.userId !== userId ||
      typeof parsed.mimeType !== "string" ||
      typeof parsed.byteSize !== "number" ||
      typeof parsed.originalFileName !== "string" ||
      typeof parsed.chunkSize !== "number" ||
      typeof parsed.chunkCount !== "number"
    ) {
      return null;
    }
    return parsed;
  } catch {
    return null;
  }
}

export async function deleteVerificationUpload(
  userId: string,
  uploadId: string,
  chunkCount: number,
): Promise<void> {
  const safeUserId = assertSafeUserId(userId);
  if (!safeUserId || !isVerificationUploadId(uploadId)) return;

  await deletePrivateAsset(FOLDER, metaFileName(safeUserId, uploadId));
  for (let index = 0; index < chunkCount; index += 1) {
    await deletePrivateAsset(
      FOLDER,
      chunkFileName(safeUserId, uploadId, index),
    );
  }
}

export async function createVerificationUpload(
  userId: string,
  input: {
    mimeType: string;
    byteSize: number;
    originalFileName: string;
  },
): Promise<{ ok: true; plan: VerificationUploadPlan } | UploadFailure> {
  const safeUserId = assertSafeUserId(userId);
  if (!safeUserId) return fail("Upload not allowed.", 403);

  if (!Number.isInteger(input.byteSize) || input.byteSize <= 0) {
    return fail("File is empty.");
  }
  if (input.byteSize > VERIFICATION_MAX_BYTES) {
    return fail(
      `File must be ${VERIFICATION_MAX_BYTES / (1024 * 1024)} MB or smaller.`,
    );
  }
  if (!isAllowedVerificationMime(input.mimeType)) {
    return fail("Allowed types: PDF, JPEG, PNG, or WebP.");
  }

  const originalFileName = input.originalFileName.trim().slice(0, 255) || "document";
  const { chunkSize, chunkCount } = planVerificationUploadChunks(input.byteSize);
  const uploadId = randomUUID();
  const meta: VerificationUploadMeta = {
    userId: safeUserId,
    mimeType: input.mimeType,
    byteSize: input.byteSize,
    originalFileName,
    chunkSize,
    chunkCount,
    createdAt: new Date().toISOString(),
  };

  await writePrivateAsset({
    folder: FOLDER,
    fileName: metaFileName(safeUserId, uploadId),
    buffer: Buffer.from(JSON.stringify(meta), "utf8"),
    contentType: "application/json",
  });

  return { ok: true, plan: { uploadId, chunkSize, chunkCount } };
}

export async function writeVerificationUploadChunk(
  userId: string,
  uploadId: string,
  index: number,
  chunk: Buffer,
): Promise<{ ok: true } | UploadFailure> {
  const safeUserId = assertSafeUserId(userId);
  if (!safeUserId) return fail("Upload not allowed.", 403);
  if (!isVerificationUploadId(uploadId)) {
    return fail("Upload not found.", 404);
  }
  if (!Number.isInteger(index) || index < 0) {
    return fail("Invalid upload chunk.");
  }

  const meta = await readMeta(safeUserId, uploadId);
  if (!meta) return fail("Upload not found.", 404);
  if (index >= meta.chunkCount) return fail("Invalid upload chunk.");

  const expected = expectedVerificationChunkBytes(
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
    fileName: chunkFileName(safeUserId, uploadId, index),
    buffer: chunk,
    contentType: "application/octet-stream",
  });

  return { ok: true };
}

export async function assembleVerificationUpload(
  userId: string,
  uploadId: string,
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
  const safeUserId = assertSafeUserId(userId);
  if (!safeUserId) return fail("Upload not allowed.", 403);
  if (!isVerificationUploadId(uploadId)) {
    return fail("Upload not found.", 404);
  }

  const meta = await readMeta(safeUserId, uploadId);
  if (!meta) return fail("Upload not found.", 404);

  const parts = await Promise.all(
    Array.from({ length: meta.chunkCount }, async (_, index) => {
      try {
        const part = await readPrivateAsset(
          FOLDER,
          chunkFileName(safeUserId, uploadId, index),
        );
        const expected = expectedVerificationChunkBytes(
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

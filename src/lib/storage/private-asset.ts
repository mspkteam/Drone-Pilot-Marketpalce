import { del, get, put } from "@vercel/blob";
import fs from "fs/promises";
import path from "path";
import { isBlobStorageConfigured } from "@/lib/storage/public-asset";
import {
  deleteR2Object,
  isR2Configured,
  readR2Object,
  writeR2Object,
} from "@/lib/storage/r2";

export type WritePrivateAssetInput = {
  /** Prefix under the store / local `storage/` dir, e.g. `support`. */
  folder: string;
  fileName: string;
  buffer: Buffer;
  contentType?: string;
};

export type BlobStoreAccess = "public" | "private";

function isProductionRuntime(): boolean {
  return (
    process.env.VERCEL_ENV === "production" ||
    process.env.NODE_ENV === "production"
  );
}

/**
 * Blob store access mode. Vercel Blob stores are created as public or private
 * and cannot be switched afterward.
 *
 * - Explicit `BLOB_ACCESS_MODE=public|private` always wins.
 * - Non-production may omit the var (defaults to `public` for local/dev).
 * - Production writes must set the var explicitly (see `requireBlobStoreAccessForWrite`).
 *
 * App routes still gate downloads (support, verifications, deliveries, PDFs);
 * with a public store the blob URL itself is fetchable if known.
 */
export function getBlobStoreAccess(): BlobStoreAccess {
  const mode = process.env.BLOB_ACCESS_MODE?.trim().toLowerCase();
  if (mode === "private") return "private";
  if (mode === "public") return "public";
  return "public";
}

/**
 * Production must declare Blob ACL explicitly so sensitive uploads are not
 * silently written with an unreviewed public default.
 */
export function requireBlobStoreAccessForWrite(): BlobStoreAccess {
  const mode = process.env.BLOB_ACCESS_MODE?.trim().toLowerCase();
  if (mode === "private" || mode === "public") return mode;
  if (isProductionRuntime()) {
    throw new Error(
      'BLOB_ACCESS_MODE must be set to "public" or "private" in production (must match your Vercel Blob store type).',
    );
  }
  return "public";
}

function blobToken(): string {
  return process.env.BLOB_READ_WRITE_TOKEN!.trim();
}

function safeFileName(fileName: string): string {
  return path.basename(fileName);
}

function localDir(folder: string): string {
  return path.join(
    /*turbopackIgnore: true*/ process.cwd(),
    "storage",
    ...folder.replace(/^\/+|\/+$/g, "").split("/"),
  );
}

async function streamToBuffer(
  stream: ReadableStream<Uint8Array>,
): Promise<Buffer> {
  return Buffer.from(await new Response(stream).arrayBuffer());
}

/**
 * Persist a sensitive app file (support, verification, deliveries, issued PDFs).
 * Prefer Cloudflare R2 when configured, then Vercel Blob, else local `storage/`.
 * Returns the stored file name (same contract as the legacy disk helpers).
 */
export async function writePrivateAsset(
  input: WritePrivateAssetInput,
): Promise<string> {
  const fileName = safeFileName(input.fileName);
  const folder = input.folder.replace(/^\/+|\/+$/g, "");
  const pathname = `${folder}/${fileName}`;

  if (isR2Configured()) {
    try {
      await writeR2Object({
        pathname,
        buffer: input.buffer,
        contentType: input.contentType,
      });
      return fileName;
    } catch (error) {
      const message =
        error instanceof Error ? error.message : "Unknown storage error.";
      throw new Error(`File storage failed: ${message}`);
    }
  }

  if (isBlobStorageConfigured()) {
    try {
      await put(pathname, input.buffer, {
        access: requireBlobStoreAccessForWrite(),
        addRandomSuffix: false,
        allowOverwrite: true,
        token: blobToken(),
        ...(input.contentType ? { contentType: input.contentType } : {}),
      });
    } catch (error) {
      const message =
        error instanceof Error ? error.message : "Unknown storage error.";
      throw new Error(`File storage failed: ${message}`);
    }
    return fileName;
  }

  const dir = localDir(folder);
  await fs.mkdir(dir, { recursive: true });
  await fs.writeFile(path.join(dir, fileName), input.buffer);
  return fileName;
}

/**
 * Read a private file by folder + file name.
 * Tries R2, then Blob, then local disk (legacy files).
 */
export async function readPrivateAsset(
  folder: string,
  fileName: string,
): Promise<Buffer> {
  const safe = safeFileName(fileName);
  const cleanFolder = folder.replace(/^\/+|\/+$/g, "");
  const pathname = `${cleanFolder}/${safe}`;

  if (isR2Configured()) {
    try {
      const fromR2 = await readR2Object(pathname);
      if (fromR2) return fromR2;
    } catch {
      // Fall through for pre-R2 files.
    }
  }

  if (isBlobStorageConfigured()) {
    try {
      const result = await get(pathname, {
        access: getBlobStoreAccess(),
        useCache: false,
        token: blobToken(),
      });
      if (result?.statusCode === 200 && result.stream) {
        return streamToBuffer(result.stream);
      }
    } catch {
      // Fall through to local disk for pre-Blob files.
    }
  }

  return fs.readFile(path.join(localDir(cleanFolder), safe));
}

/** Best-effort delete of a stored file (R2, Blob, and/or local disk). */
export async function deletePrivateAsset(
  folder: string,
  fileName: string,
): Promise<void> {
  const safe = safeFileName(fileName);
  const cleanFolder = folder.replace(/^\/+|\/+$/g, "");
  const pathname = `${cleanFolder}/${safe}`;

  if (isR2Configured()) {
    await deleteR2Object(pathname);
  }

  if (isBlobStorageConfigured()) {
    try {
      await del(pathname, { token: blobToken() });
    } catch {
      /* already gone or not on Blob */
    }
  }

  try {
    await fs.unlink(path.join(localDir(cleanFolder), safe));
  } catch {
    /* already gone or never on disk */
  }
}

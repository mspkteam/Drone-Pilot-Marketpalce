import { put } from "@vercel/blob";
import fs from "fs/promises";
import path from "path";
import {
  isR2Configured,
  publicR2Url,
  writeR2Object,
} from "@/lib/storage/r2";

/**
 * Public media uploads (certificates, wings, shop, CMS).
 * Prefer Cloudflare R2 when configured, then Vercel Blob, else `/public`.
 */
export function isBlobStorageConfigured(): boolean {
  const token = process.env.BLOB_READ_WRITE_TOKEN?.trim();
  // `vercel env pull` may write the literal placeholder `[SENSITIVE]`.
  return Boolean(token && token !== "[SENSITIVE]");
}

function blobToken(): string {
  return process.env.BLOB_READ_WRITE_TOKEN!.trim();
}

export type WritePublicAssetInput = {
  /** Path prefix inside the store / public folder, e.g. `certificates` or `shop/products`. */
  folder: string;
  fileName: string;
  buffer: Buffer;
  contentType: string;
};

/**
 * Persist a public asset and return a URL usable in `<img src>` / DB fields.
 * R2 → `R2_PUBLIC_BASE_URL/...` (required for public media on R2)
 * Blob → absolute `https://…public.blob.vercel-storage.com/…`
 * Local → relative `/folder/file.ext`
 */
export async function writePublicAsset(
  input: WritePublicAssetInput,
): Promise<string> {
  const folder = input.folder.replace(/^\/+|\/+$/g, "");
  const pathname = `${folder}/${input.fileName}`;

  if (isR2Configured()) {
    const publicUrl = publicR2Url(pathname);
    if (!publicUrl) {
      throw new Error(
        "Cloudflare R2 is configured but R2_PUBLIC_BASE_URL is missing. Set a public bucket URL or custom domain for public media.",
      );
    }
    try {
      await writeR2Object({
        pathname,
        buffer: input.buffer,
        contentType: input.contentType,
      });
      return publicUrl;
    } catch (error) {
      const message =
        error instanceof Error ? error.message : "Unknown storage error.";
      throw new Error(`File storage failed: ${message}`);
    }
  }

  if (isBlobStorageConfigured()) {
    try {
      const blob = await put(pathname, input.buffer, {
        access: "public",
        contentType: input.contentType,
        addRandomSuffix: false,
        allowOverwrite: true,
        // Explicit token — avoids OIDC-only failures in local/dev.
        token: blobToken(),
      });
      return blob.url;
    } catch (error) {
      const message =
        error instanceof Error ? error.message : "Unknown storage error.";
      throw new Error(`File storage failed: ${message}`);
    }
  }

  // On Vercel, the filesystem is ephemeral — local /public writes do not persist.
  if (process.env.VERCEL) {
    throw new Error(
      "File storage is not configured for production. Set R2_* or BLOB_READ_WRITE_TOKEN in Vercel env.",
    );
  }

  const dir = path.join(
    /*turbopackIgnore: true*/ process.cwd(),
    "public",
    ...folder.split("/"),
  );
  await fs.mkdir(dir, { recursive: true });
  await fs.writeFile(path.join(dir, input.fileName), input.buffer);
  return `/${pathname}`;
}

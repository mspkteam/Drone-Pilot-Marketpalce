import {
  DeleteObjectCommand,
  GetObjectCommand,
  PutObjectCommand,
  S3Client,
} from "@aws-sdk/client-s3";

export type R2Config = {
  accountId: string;
  accessKeyId: string;
  secretAccessKey: string;
  bucket: string;
  /** Public CDN / R2.dev base URL for public assets (no trailing slash). */
  publicBaseUrl: string | null;
};

function env(name: string): string | null {
  const value = process.env[name]?.trim();
  if (!value || value === "[SENSITIVE]") return null;
  return value;
}

/** True when Cloudflare R2 credentials + bucket are fully configured. */
export function isR2Configured(): boolean {
  return getR2Config() != null;
}

export function getR2Config(): R2Config | null {
  const accountId = env("R2_ACCOUNT_ID");
  const accessKeyId = env("R2_ACCESS_KEY_ID");
  const secretAccessKey = env("R2_SECRET_ACCESS_KEY");
  const bucket = env("R2_BUCKET");
  if (!accountId || !accessKeyId || !secretAccessKey || !bucket) return null;

  const publicBaseUrl = env("R2_PUBLIC_BASE_URL");
  return {
    accountId,
    accessKeyId,
    secretAccessKey,
    bucket,
    publicBaseUrl: publicBaseUrl
      ? publicBaseUrl.replace(/\/+$/, "")
      : null,
  };
}

let cachedClient: S3Client | null = null;
let cachedKey: string | null = null;

function r2Client(config: R2Config): S3Client {
  const key = `${config.accountId}:${config.accessKeyId}:${config.bucket}`;
  if (cachedClient && cachedKey === key) return cachedClient;
  cachedClient = new S3Client({
    region: "auto",
    endpoint: `https://${config.accountId}.r2.cloudflarestorage.com`,
    credentials: {
      accessKeyId: config.accessKeyId,
      secretAccessKey: config.secretAccessKey,
    },
  });
  cachedKey = key;
  return cachedClient;
}

async function bodyToBuffer(
  body: AsyncIterable<Uint8Array> | ReadableStream | Blob | undefined,
): Promise<Buffer> {
  if (!body) return Buffer.alloc(0);
  if (body instanceof Blob) {
    return Buffer.from(await body.arrayBuffer());
  }
  if (typeof (body as ReadableStream).getReader === "function") {
    return Buffer.from(await new Response(body as ReadableStream).arrayBuffer());
  }
  const chunks: Buffer[] = [];
  for await (const chunk of body as AsyncIterable<Uint8Array>) {
    chunks.push(Buffer.from(chunk));
  }
  return Buffer.concat(chunks);
}

export async function writeR2Object(input: {
  pathname: string;
  buffer: Buffer;
  contentType?: string;
}): Promise<void> {
  const config = getR2Config();
  if (!config) throw new Error("Cloudflare R2 is not configured.");
  await r2Client(config).send(
    new PutObjectCommand({
      Bucket: config.bucket,
      Key: input.pathname.replace(/^\/+/, ""),
      Body: input.buffer,
      ContentType: input.contentType,
    }),
  );
}

export async function readR2Object(pathname: string): Promise<Buffer | null> {
  const config = getR2Config();
  if (!config) return null;
  try {
    const result = await r2Client(config).send(
      new GetObjectCommand({
        Bucket: config.bucket,
        Key: pathname.replace(/^\/+/, ""),
      }),
    );
    return bodyToBuffer(result.Body as AsyncIterable<Uint8Array> | undefined);
  } catch (error) {
    const name =
      error && typeof error === "object" && "name" in error
        ? String((error as { name: string }).name)
        : "";
    if (name === "NoSuchKey" || name === "NotFound") return null;
    throw error;
  }
}

export async function deleteR2Object(pathname: string): Promise<void> {
  const config = getR2Config();
  if (!config) return;
  try {
    await r2Client(config).send(
      new DeleteObjectCommand({
        Bucket: config.bucket,
        Key: pathname.replace(/^\/+/, ""),
      }),
    );
  } catch {
    /* already gone */
  }
}

/** Absolute public URL when `R2_PUBLIC_BASE_URL` is set. */
export function publicR2Url(pathname: string): string | null {
  const config = getR2Config();
  if (!config?.publicBaseUrl) return null;
  const key = pathname.replace(/^\/+/, "");
  return `${config.publicBaseUrl}/${key}`;
}

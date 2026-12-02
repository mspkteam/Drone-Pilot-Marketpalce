import { generateSecret, generateURI, verify } from "otplib";
import QRCode from "qrcode";
import { hashPassword, verifyPassword } from "@/lib/auth/password";
import {
  decryptTotpSecret,
  encryptTotpSecret,
} from "@/lib/auth/totp-crypto";

const ISSUER = "Remote Air Service";
const BACKUP_COUNT = 8;

export function createTotpSecret(): string {
  return generateSecret();
}

export function buildTotpUri(secret: string, email: string): string {
  return generateURI({
    issuer: ISSUER,
    label: email,
    secret,
  });
}

export async function totpQrDataUrl(uri: string): Promise<string> {
  return QRCode.toDataURL(uri, { margin: 1, width: 200 });
}

export async function verifyTotpToken(
  secret: string,
  token: string,
): Promise<boolean> {
  const cleaned = token.replace(/\s+/g, "").trim();
  if (!/^\d{6}$/.test(cleaned)) return false;
  const result = await verify({ secret, token: cleaned });
  return Boolean(result?.valid);
}

export function encryptSecretForStorage(secret: string): string {
  return encryptTotpSecret(secret);
}

export function decryptSecretFromStorage(enc: string): string {
  return decryptTotpSecret(enc);
}

export function generateBackupCodes(): string[] {
  const codes: string[] = [];
  for (let i = 0; i < BACKUP_COUNT; i++) {
    const raw = generateSecret().replace(/=+$/g, "").slice(0, 10).toUpperCase();
    codes.push(`${raw.slice(0, 5)}-${raw.slice(5)}`);
  }
  return codes;
}

export async function hashBackupCodes(codes: string[]): Promise<string> {
  const hashes = await Promise.all(codes.map((c) => hashPassword(normalizeBackup(c))));
  return JSON.stringify(hashes);
}

export async function consumeBackupCode(
  codesJson: string | null | undefined,
  input: string,
): Promise<{ ok: true; nextJson: string } | { ok: false }> {
  if (!codesJson) return { ok: false };
  let hashes: string[];
  try {
    hashes = JSON.parse(codesJson) as string[];
  } catch {
    return { ok: false };
  }
  if (!Array.isArray(hashes) || hashes.length === 0) return { ok: false };

  const needle = normalizeBackup(input);
  for (let i = 0; i < hashes.length; i++) {
    if (await verifyPassword(needle, hashes[i]!)) {
      const next = hashes.filter((_, idx) => idx !== i);
      return { ok: true, nextJson: JSON.stringify(next) };
    }
  }
  return { ok: false };
}

function normalizeBackup(code: string): string {
  return code.replace(/[\s-]/g, "").toUpperCase();
}

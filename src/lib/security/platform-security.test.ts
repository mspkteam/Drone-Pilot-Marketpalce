import assert from "node:assert/strict";
import { existsSync, readdirSync, readFileSync } from "node:fs";
import { join, relative } from "node:path";
import { describe, it } from "node:test";
import {
  isProductionHardenedEnvironment,
  isTestInstantDeleteEnabled,
  isValidTestInstantDeleteParam,
} from "@/lib/account/test-instant-delete";
import { requireCronAuth } from "@/lib/security/cron-auth";

const ROOT = process.cwd();
const SRC = join(ROOT, "src");

function collectFiles(dir: string, exts: Set<string>): string[] {
  const out: string[] = [];
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    const full = join(dir, entry.name);
    if (entry.isDirectory()) {
      if (entry.name === "generated" || entry.name === "node_modules") continue;
      out.push(...collectFiles(full, exts));
      continue;
    }
    const lower = entry.name.toLowerCase();
    for (const ext of exts) {
      if (lower.endsWith(ext)) {
        out.push(full);
        break;
      }
    }
  }
  return out;
}

function read(rel: string) {
  return readFileSync(join(ROOT, rel), "utf8");
}

describe("platform dangerous-pattern scan", () => {
  it("does not use eval / new Function in app source", () => {
    const files = collectFiles(SRC, new Set([".ts", ".tsx", ".js", ".jsx"]));
    const hits: string[] = [];
    for (const file of files) {
      if (file.includes(`${join("src", "generated")}`)) continue;
      const src = readFileSync(file, "utf8");
      if (/\beval\s*\(/.test(src) || /\bnew\s+Function\s*\(/.test(src)) {
        hits.push(relative(ROOT, file));
      }
    }
    assert.deepEqual(hits, [], `Forbidden eval/Function:\n${hits.join("\n")}`);
  });

  it("does not use Prisma unsafe raw SQL helpers", () => {
    const files = collectFiles(SRC, new Set([".ts", ".tsx"]));
    const hits: string[] = [];
    for (const file of files) {
      if (file.endsWith(".test.ts") || file.endsWith(".test.tsx")) continue;
      const src = readFileSync(file, "utf8");
      // Match real calls: prisma.$queryRawUnsafe( … — not documentation strings.
      if (/\$queryRawUnsafe\s*\(|\$executeRawUnsafe\s*\(/.test(src)) {
        hits.push(relative(ROOT, file));
      }
    }
    assert.deepEqual(hits, [], `Unsafe Prisma raw SQL:\n${hits.join("\n")}`);
  });

  it("limits dangerouslySetInnerHTML to known JSON-LD surfaces", () => {
    const files = collectFiles(SRC, new Set([".tsx", ".jsx"]));
    const hits: string[] = [];
    for (const file of files) {
      const src = readFileSync(file, "utf8");
      if (!src.includes("dangerouslySetInnerHTML")) continue;
      const rel = relative(ROOT, file).replace(/\\/g, "/");
      // Allowed: marketing job JSON-LD only.
      if (rel === "src/app/(marketing)/jobs/[id]/page.tsx") continue;
      hits.push(rel);
    }
    assert.deepEqual(
      hits,
      [],
      `Unexpected dangerouslySetInnerHTML:\n${hits.join("\n")}`,
    );
  });
});

describe("platform auth & surface hardening", () => {
  it("middleware gates dashboard and marketing lock paths", () => {
    const src = read("src/middleware.ts");
    assert.match(src, /\/dashboard\/:path\*/);
    assert.match(src, /marketingPathGuard|isPublicMarketingPathAllowed/);
    assert.match(src, /middlewareMissingAuthSecret|AUTH_SECRET/);
    assert.match(src, /isProductionRuntime|VERCEL_ENV/);
  });

  it("upload routes require authentication", () => {
    const routes = [
      "src/app/api/uploads/image/route.ts",
      "src/app/api/admin/cms/upload/route.ts",
      "src/app/api/admin/shop/products/upload/route.ts",
      "src/app/api/admin/certificate-templates/upload/route.ts",
      "src/app/api/admin/wing-definitions/upload/route.ts",
    ];
    for (const route of routes) {
      const src = read(route);
      assert.match(
        src,
        /auth\(|requireAdmin|requirePilot|requireClient/,
        `${route} missing auth`,
      );
    }
  });

  it("support file download checks requester / guest / admin", () => {
    const src = read("src/app/api/support/files/[name]/route.ts");
    assert.match(src, /auth\(/);
    assert.match(src, /guestToken/);
    assert.match(src, /isAdminRole/);
    assert.match(src, /Access denied/);
  });

  it("private asset storage basenames filenames (no path traversal)", () => {
    const src = read("src/lib/storage/private-asset.ts");
    assert.match(src, /path\.basename\(fileName\)/);
  });

  it("cron routes use requireCronAuth", () => {
    assert.match(read("src/app/api/cron/release-payments/route.ts"), /requireCronAuth/);
    assert.match(read("src/app/api/cron/purge-deactivated/route.ts"), /requireCronAuth/);
    assert.match(
      read("src/app/api/cron/job-unlock-notifications/route.ts"),
      /requireCronAuth/,
    );
  });

  it("stripe webhook rejects unsigned production payloads", () => {
    const src = read("src/app/api/stripe/webhook/route.ts");
    assert.match(src, /constructEvent/);
    assert.match(src, /Webhook secret not configured/);
  });

  it("account + notification APIs require a session", () => {
    for (const route of [
      "src/app/api/account/route.ts",
      "src/app/api/account/password/route.ts",
      "src/app/api/notifications/route.ts",
      "src/app/api/messages/unread-count/route.ts",
    ]) {
      assert.match(read(route), /auth\(/, `${route} missing auth()`);
    }
  });
});

describe("test instant delete gate", () => {
  it("allows instant delete on Vercel Production when ALLOW_TEST_INSTANT_DELETE is set", () => {
    const prevVercel = process.env.VERCEL_ENV;
    const prevAllow = process.env.ALLOW_TEST_INSTANT_DELETE;
    const prevToken = process.env.TEST_INSTANT_DELETE_TOKEN;
    const prevNode = process.env.NODE_ENV;
    try {
      process.env.VERCEL_ENV = "production";
      process.env.ALLOW_TEST_INSTANT_DELETE = "true";
      delete process.env.TEST_INSTANT_DELETE_TOKEN;
      process.env.NODE_ENV = "production";
      assert.equal(isProductionHardenedEnvironment(), true);
      assert.equal(isTestInstantDeleteEnabled(), true);
      assert.equal(isValidTestInstantDeleteParam("1"), true);
    } finally {
      if (prevVercel === undefined) delete process.env.VERCEL_ENV;
      else process.env.VERCEL_ENV = prevVercel;
      if (prevAllow === undefined) delete process.env.ALLOW_TEST_INSTANT_DELETE;
      else process.env.ALLOW_TEST_INSTANT_DELETE = prevAllow;
      if (prevToken === undefined) delete process.env.TEST_INSTANT_DELETE_TOKEN;
      else process.env.TEST_INSTANT_DELETE_TOKEN = prevToken;
      if (prevNode === undefined) delete process.env.NODE_ENV;
      else process.env.NODE_ENV = prevNode;
    }
  });

  it("stays disabled on Production when no allow flag or token is set", () => {
    const prevVercel = process.env.VERCEL_ENV;
    const prevAllow = process.env.ALLOW_TEST_INSTANT_DELETE;
    const prevToken = process.env.TEST_INSTANT_DELETE_TOKEN;
    const prevNode = process.env.NODE_ENV;
    try {
      process.env.VERCEL_ENV = "production";
      delete process.env.ALLOW_TEST_INSTANT_DELETE;
      delete process.env.TEST_INSTANT_DELETE_TOKEN;
      process.env.NODE_ENV = "production";
      assert.equal(isTestInstantDeleteEnabled(), false);
      assert.equal(isValidTestInstantDeleteParam("1"), false);
    } finally {
      if (prevVercel === undefined) delete process.env.VERCEL_ENV;
      else process.env.VERCEL_ENV = prevVercel;
      if (prevAllow === undefined) delete process.env.ALLOW_TEST_INSTANT_DELETE;
      else process.env.ALLOW_TEST_INSTANT_DELETE = prevAllow;
      if (prevToken === undefined) delete process.env.TEST_INSTANT_DELETE_TOKEN;
      else process.env.TEST_INSTANT_DELETE_TOKEN = prevToken;
      if (prevNode === undefined) delete process.env.NODE_ENV;
      else process.env.NODE_ENV = prevNode;
    }
  });

  it("route file documents the production-disabled gate", () => {
    const src = read("src/app/api/account/test-instant-delete/route.ts");
    assert.match(src, /isTestInstantDeleteEnabled/);
    assert.match(src, /Authentication required/);
    assert.match(src, /emailsMatchForTestDelete/);
  });
});

describe("repository secret hygiene", () => {
  it("does not track real env files", () => {
    assert.equal(existsSync(join(ROOT, ".env.example")), true);
    const gitignore = read(".gitignore");
    assert.match(gitignore, /\.env/);
  });

  it("example env does not embed live secrets", () => {
    const example = read(".env.example");
    assert.doesNotMatch(example, /sk_live_/);
    assert.doesNotMatch(example, /sk_test_[A-Za-z0-9]{20,}/);
    assert.doesNotMatch(example, /whsec_[A-Za-z0-9]{16,}/);
  });

  it("cron auth helper rejects wrong bearer", () => {
    const prev = process.env.CRON_SECRET;
    process.env.CRON_SECRET = "platform-sec-secret";
    try {
      const bad = requireCronAuth(
        new Request("http://localhost/cron", {
          headers: { authorization: "Bearer wrong" },
        }),
      );
      assert.equal(bad.ok, false);
    } finally {
      if (prev === undefined) delete process.env.CRON_SECRET;
      else process.env.CRON_SECRET = prev;
    }
  });
});

describe("dispute resolve is admin-gated", () => {
  it("resolve route uses admin auth", () => {
    const src = read("src/app/api/admin/disputes/[id]/resolve/route.ts");
    assert.match(
      src,
      /requireAdminSession|requireAdminPermission|requireSuperAdminSession|requireModeratorSession/,
    );
  });
});

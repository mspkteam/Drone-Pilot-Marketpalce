import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
  getBlobStoreAccess,
  requireBlobStoreAccessForWrite,
} from "@/lib/storage/private-asset";

describe("private asset blob access mode", () => {
  it("honors explicit public/private and defaults public when unset", () => {
    const prevMode = process.env.BLOB_ACCESS_MODE;
    const prevVercel = process.env.VERCEL_ENV;
    try {
      delete process.env.BLOB_ACCESS_MODE;
      delete process.env.VERCEL_ENV;

      assert.equal(getBlobStoreAccess(), "public");
      // Local/test runners are not Vercel production — write default is public.
      if (process.env.NODE_ENV !== "production") {
        assert.equal(requireBlobStoreAccessForWrite(), "public");
      }

      process.env.BLOB_ACCESS_MODE = "public";
      assert.equal(getBlobStoreAccess(), "public");
      assert.equal(requireBlobStoreAccessForWrite(), "public");

      process.env.BLOB_ACCESS_MODE = "PRIVATE";
      assert.equal(getBlobStoreAccess(), "private");
      assert.equal(requireBlobStoreAccessForWrite(), "private");
    } finally {
      if (prevMode === undefined) delete process.env.BLOB_ACCESS_MODE;
      else process.env.BLOB_ACCESS_MODE = prevMode;
      if (prevVercel === undefined) delete process.env.VERCEL_ENV;
      else process.env.VERCEL_ENV = prevVercel;
    }
  });

  it("requires explicit BLOB_ACCESS_MODE for writes when VERCEL_ENV=production", () => {
    const prevMode = process.env.BLOB_ACCESS_MODE;
    const prevVercel = process.env.VERCEL_ENV;
    try {
      delete process.env.BLOB_ACCESS_MODE;
      process.env.VERCEL_ENV = "production";

      assert.throws(
        () => requireBlobStoreAccessForWrite(),
        /BLOB_ACCESS_MODE must be set/,
      );

      process.env.BLOB_ACCESS_MODE = "public";
      assert.equal(requireBlobStoreAccessForWrite(), "public");
    } finally {
      if (prevMode === undefined) delete process.env.BLOB_ACCESS_MODE;
      else process.env.BLOB_ACCESS_MODE = prevMode;
      if (prevVercel === undefined) delete process.env.VERCEL_ENV;
      else process.env.VERCEL_ENV = prevVercel;
    }
  });
});

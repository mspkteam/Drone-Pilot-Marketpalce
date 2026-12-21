import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
  VERIFICATION_UPLOAD_CHUNK_BYTES,
  expectedVerificationChunkBytes,
  isVerificationUploadId,
  planVerificationUploadChunks,
} from "@/lib/verification/chunked-upload";

describe("verification chunked upload planning", () => {
  it("keeps each chunk under the Vercel request body limit", () => {
    assert.ok(VERIFICATION_UPLOAD_CHUNK_BYTES < 4.5 * 1024 * 1024);
  });

  it("splits a 10 MB file into multiple chunks", () => {
    const plan = planVerificationUploadChunks(10 * 1024 * 1024);
    assert.equal(plan.chunkSize, VERIFICATION_UPLOAD_CHUNK_BYTES);
    assert.ok(plan.chunkCount > 1);
    assert.equal(
      expectedVerificationChunkBytes(
        10 * 1024 * 1024,
        plan.chunkSize,
        plan.chunkCount,
        plan.chunkCount - 1,
      ),
      10 * 1024 * 1024 - plan.chunkSize * (plan.chunkCount - 1),
    );
  });

  it("uses a single chunk for small files", () => {
    const plan = planVerificationUploadChunks(1200);
    assert.equal(plan.chunkCount, 1);
    assert.equal(
      expectedVerificationChunkBytes(1200, plan.chunkSize, plan.chunkCount, 0),
      1200,
    );
  });

  it("accepts UUID upload ids only", () => {
    assert.equal(
      isVerificationUploadId("550e8400-e29b-41d4-a716-446655440000"),
      true,
    );
    assert.equal(isVerificationUploadId("../etc/passwd"), false);
    assert.equal(isVerificationUploadId("not-a-uuid"), false);
  });
});

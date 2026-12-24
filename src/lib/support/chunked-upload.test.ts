import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
  SUPPORT_UPLOAD_CHUNK_BYTES,
  expectedSupportChunkBytes,
  isSupportUploadId,
  parseSupportUploadRefs,
  planSupportUploadChunks,
} from "@/lib/support/chunked-upload";
import {
  SUPPORT_MAX_ATTACHMENTS,
  SUPPORT_MAX_BYTES,
} from "@/lib/support/constants";

describe("support chunked upload planning", () => {
  it("allows 10 MB support attachments", () => {
    assert.equal(SUPPORT_MAX_BYTES, 10 * 1024 * 1024);
  });

  it("allows up to 10 support attachments", () => {
    assert.equal(SUPPORT_MAX_ATTACHMENTS, 10);
  });

  it("keeps each chunk under the Vercel request body limit", () => {
    assert.ok(SUPPORT_UPLOAD_CHUNK_BYTES < 4.5 * 1024 * 1024);
  });

  it("splits a 10 MB file into multiple chunks", () => {
    const plan = planSupportUploadChunks(10 * 1024 * 1024);
    assert.equal(plan.chunkSize, SUPPORT_UPLOAD_CHUNK_BYTES);
    assert.ok(plan.chunkCount > 1);
    assert.equal(
      expectedSupportChunkBytes(
        10 * 1024 * 1024,
        plan.chunkSize,
        plan.chunkCount,
        plan.chunkCount - 1,
      ),
      10 * 1024 * 1024 - plan.chunkSize * (plan.chunkCount - 1),
    );
  });

  it("accepts UUID upload ids only", () => {
    assert.equal(
      isSupportUploadId("550e8400-e29b-41d4-a716-446655440000"),
      true,
    );
    assert.equal(isSupportUploadId("../etc/passwd"), false);
  });

  it("parses upload refs from JSON bodies", () => {
    assert.deepEqual(parseSupportUploadRefs(undefined), []);
    assert.deepEqual(
      parseSupportUploadRefs([
        { uploadId: "abc", uploadToken: "tok" },
      ]),
      [{ uploadId: "abc", uploadToken: "tok" }],
    );
    assert.equal(parseSupportUploadRefs([{ uploadId: "abc" }]), null);
  });
});

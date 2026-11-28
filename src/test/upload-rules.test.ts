import { describe, expect, it } from "vitest";
import { checkUpload } from "@/lib/upload-rules";

const MB = 1024 * 1024;

describe("document upload rules", () => {
  it("accepts PDF, JPG and PNG documents", () => {
    expect(checkUpload({ type: "application/pdf", size: MB })).toBe("ok");
    expect(checkUpload({ type: "image/jpeg", size: MB })).toBe("ok");
    expect(checkUpload({ type: "image/png", size: MB })).toBe("ok");
  });

  it("rejects other file types", () => {
    expect(checkUpload({ type: "application/msword", size: MB })).toBe("type");
    expect(checkUpload({ type: "image/gif", size: MB })).toBe("type");
    expect(checkUpload({ type: "", size: MB })).toBe("type");
  });

  it("rejects files over 5 MB and empty files", () => {
    expect(checkUpload({ type: "application/pdf", size: 5 * MB })).toBe("ok");
    expect(checkUpload({ type: "application/pdf", size: 5 * MB + 1 })).toBe("size");
    expect(checkUpload({ type: "image/png", size: 0 })).toBe("size");
  });
});

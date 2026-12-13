import { describe, expect, it } from "bun:test";

import { detectMimeFromBuffer, resolveTrustedMime } from "@/core/use-cases/tickets/mime-detect";
import { ALLOWED_ATTACHMENT_MIMES } from "@/core/services/tickets/attachment-policy";

describe("mime-detect", () => {
  it("detects JPEG magic bytes", () => {
    const buf = Uint8Array.from([0xff, 0xd8, 0xff, 0xe0, 0x00, 0x10]);
    expect(detectMimeFromBuffer(buf)).toBe("image/jpeg");
  });

  it("detects PNG magic bytes", () => {
    const buf = Uint8Array.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
    expect(detectMimeFromBuffer(buf)).toBe("image/png");
  });

  it("detects PDF magic bytes", () => {
    const buf = Uint8Array.from([0x25, 0x50, 0x44, 0x46, 0x2d, 0x31, 0x2e]);
    expect(detectMimeFromBuffer(buf)).toBe("application/pdf");
  });

  it("rejects spoofed mime when magic does not match", () => {
    const buf = Uint8Array.from([0x00, 0x01, 0x02, 0x03]);
    expect(
      resolveTrustedMime({
        buffer: buf,
        namaFile: "evil.jpg",
        claimedMime: "image/jpeg",
        allowed: ALLOWED_ATTACHMENT_MIMES,
      }),
    ).toBeNull();
  });

  it("accepts JPEG when magic matches regardless of claimed mime", () => {
    const buf = Uint8Array.from([0xff, 0xd8, 0xff, 0xe0, 0x00, 0x10]);
    expect(
      resolveTrustedMime({
        buffer: buf,
        namaFile: "photo.bin",
        claimedMime: "application/octet-stream",
        allowed: ALLOWED_ATTACHMENT_MIMES,
      }),
    ).toBe("image/jpeg");
  });

  it("maps OOXML zip + .docx extension to wordprocessingml", () => {
    const buf = Uint8Array.from([0x50, 0x4b, 0x03, 0x04, 0x00, 0x00]);
    expect(
      resolveTrustedMime({
        buffer: buf,
        namaFile: "doc.docx",
        claimedMime: "application/octet-stream",
        allowed: ALLOWED_ATTACHMENT_MIMES,
      }),
    ).toBe("application/vnd.openxmlformats-officedocument.wordprocessingml.document");
  });
});

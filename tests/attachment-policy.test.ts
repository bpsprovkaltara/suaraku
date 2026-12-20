import { describe, expect, it } from "bun:test";

import {
  MAX_ATTACHMENT_BYTES,
  validateAttachmentInput,
} from "@/core/services/tickets/attachment-policy";

describe("attachment-policy", () => {
  it("menerima PDF dalam batas ukuran", () => {
    expect(
      validateAttachmentInput({
        namaFile: "laporan.pdf",
        mime: "application/pdf",
        size: 1024,
      }),
    ).toBeNull();
  });

  it("menolak berkas terlalu besar", () => {
    expect(
      validateAttachmentInput({
        namaFile: "besar.pdf",
        mime: "application/pdf",
        size: MAX_ATTACHMENT_BYTES + 1,
      }),
    ).toMatch(/melebihi/i);
  });

  it("menolak mime tidak didukung", () => {
    expect(
      validateAttachmentInput({
        namaFile: "arsip.zip",
        mime: "application/zip",
        size: 100,
      }),
    ).toMatch(/tidak didukung/i);
  });
});

/** Detect MIME from magic bytes. Returns null when unrecognized. */
export function detectMimeFromBuffer(buf: Uint8Array): string | null {
  if (buf.length < 4) return null;

  // JPEG
  if (buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff) return "image/jpeg";

  // PNG
  if (
    buf.length >= 8 &&
    buf[0] === 0x89 &&
    buf[1] === 0x50 &&
    buf[2] === 0x4e &&
    buf[3] === 0x47 &&
    buf[4] === 0x0d &&
    buf[5] === 0x0a &&
    buf[6] === 0x1a &&
    buf[7] === 0x0a
  ) {
    return "image/png";
  }

  // GIF
  if (
    buf[0] === 0x47 &&
    buf[1] === 0x49 &&
    buf[2] === 0x46 &&
    buf[3] === 0x38 &&
    (buf[4] === 0x37 || buf[4] === 0x39)
  ) {
    return "image/gif";
  }

  // WebP: RIFF....WEBP
  if (
    buf.length >= 12 &&
    buf[0] === 0x52 &&
    buf[1] === 0x49 &&
    buf[2] === 0x46 &&
    buf[3] === 0x46 &&
    buf[8] === 0x57 &&
    buf[9] === 0x45 &&
    buf[10] === 0x42 &&
    buf[11] === 0x50
  ) {
    return "image/webp";
  }

  // PDF
  if (buf[0] === 0x25 && buf[1] === 0x50 && buf[2] === 0x44 && buf[3] === 0x46) {
    return "application/pdf";
  }

  // OLE Compound (legacy .doc / .xls)
  if (
    buf.length >= 8 &&
    buf[0] === 0xd0 &&
    buf[1] === 0xcf &&
    buf[2] === 0x11 &&
    buf[3] === 0xe0 &&
    buf[4] === 0xa1 &&
    buf[5] === 0xb1 &&
    buf[6] === 0x1a &&
    buf[7] === 0xe1
  ) {
    return "application/msword"; // also covers .xls OLE — validated further by allowlist+name
  }

  // ZIP-based OOXML (.docx / .xlsx) — PK\x03\x04
  if (buf[0] === 0x50 && buf[1] === 0x4b && (buf[2] === 0x03 || buf[2] === 0x05 || buf[2] === 0x07)) {
    return "application/zip";
  }

  return null;
}

const OOXML_BY_EXT: Record<string, string> = {
  docx: "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
  xlsx: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
  doc: "application/msword",
  xls: "application/vnd.ms-excel",
};

/**
 * Resolve a trusted MIME for an upload: prefer magic bytes; for ZIP/OLE containers
 * refine via filename extension when the client-claimed type is in the allowlist.
 * Returns null if the file cannot be trusted.
 */
export function resolveTrustedMime(input: {
  buffer: Uint8Array;
  namaFile: string;
  claimedMime: string;
  allowed: ReadonlySet<string>;
}): string | null {
  const detected = detectMimeFromBuffer(input.buffer);
  const ext = input.namaFile.split(".").pop()?.toLowerCase() ?? "";

  if (!detected) return null;

  if (detected === "application/zip") {
    const ooxml = OOXML_BY_EXT[ext];
    if (ooxml && input.allowed.has(ooxml)) return ooxml;
    return null;
  }

  if (detected === "application/msword") {
    // OLE container: accept only if claimed/ext maps to a legacy Office type we allow.
    const fromExt = OOXML_BY_EXT[ext];
    if (fromExt && input.allowed.has(fromExt)) return fromExt;
    if (input.allowed.has("application/msword") && (ext === "doc" || ext === "")) {
      return "application/msword";
    }
    if (input.allowed.has("application/vnd.ms-excel") && ext === "xls") {
      return "application/vnd.ms-excel";
    }
    return null;
  }

  if (!input.allowed.has(detected)) return null;
  return detected;
}

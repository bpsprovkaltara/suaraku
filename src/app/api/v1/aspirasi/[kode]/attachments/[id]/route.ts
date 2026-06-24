import type { NextRequest } from "next/server";
import { NextResponse } from "next/server";

import { requireSession, unwrap, withErrorMapping } from "@/interface-adapters/http";
import { resolveGetAspirasiAttachmentUseCase } from "@/application/composition/aspirasi";

type Ctx = { params: Promise<{ kode: string; id: string }> };

function isPreviewable(mime: string): boolean {
  return (
    (mime.startsWith("image/") && mime !== "image/svg+xml") ||
    mime === "application/pdf"
  );
}

function encodeRfc5987(value: string): string {
  return encodeURIComponent(value).replace(/['()*]/g, (char) =>
    `%${char.charCodeAt(0).toString(16).toUpperCase()}`,
  );
}

function dispositionFor(mime: string, namaFile: string, forceDownload: boolean): string {
  const mode = !forceDownload && isPreviewable(mime) ? "inline" : "attachment";
  const fallback = namaFile
    .replace(/["\\;]/g, "_")
    .replace(/[^\x20-\x7E]/g, "_")
    .slice(0, 120) || "lampiran";
  return `${mode}; filename="${fallback}"; filename*=UTF-8''${encodeRfc5987(namaFile)}`;
}

// GET = unduh / pratinjau lampiran aspirasi (publik untuk pengguna login).
export const GET = withErrorMapping(async (req: NextRequest, { params }: Ctx) => {
  await requireSession();
  const { kode, id } = await params;
  const file = unwrap(await resolveGetAspirasiAttachmentUseCase().execute(kode, id));
  const forceDownload = req.nextUrl.searchParams.get("download") === "1";

  const body = Uint8Array.from(file.buffer);

  return new NextResponse(body, {
    headers: {
      "Content-Type": file.mime,
      "Content-Disposition": dispositionFor(file.mime, file.namaFile, forceDownload),
      "X-Content-Type-Options": "nosniff",
      "Content-Security-Policy": "default-src 'none'; sandbox",
      "Cache-Control": "private, max-age=3600",
    },
  });
});

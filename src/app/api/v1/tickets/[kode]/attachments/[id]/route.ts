import type { NextRequest } from "next/server";
import { NextResponse } from "next/server";

import { requireSession, unwrap, withErrorMapping } from "@/interface-adapters/http";
import { resolveGetTicketAttachmentUseCase } from "@/application/composition/tickets";

type Ctx = { params: Promise<{ kode: string; id: string }> };

function isPreviewable(mime: string): boolean {
  // SVG is excluded: served inline it can execute embedded <script> in the app
  // origin (XSS). It is also not in the upload allowlist — this is defense in depth.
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

// GET = unduh / pratinjau lampiran dengan otorisasi canViewTicket.
export const GET = withErrorMapping(async (req: NextRequest, { params }: Ctx) => {
  const user = await requireSession();
  const { kode, id } = await params;
  const file = unwrap(await resolveGetTicketAttachmentUseCase().execute(user, kode, id));
  const forceDownload = req.nextUrl.searchParams.get("download") === "1";

  const body = Uint8Array.from(file.buffer);

  return new NextResponse(body, {
    headers: {
      "Content-Type": file.mime,
      "Content-Disposition": dispositionFor(file.mime, file.namaFile, forceDownload),
      "X-Content-Type-Options": "nosniff",
      // Neutralize any script embedded in inline-rendered content (SVG/PDF/HTML):
      // sandbox forces an opaque origin so scripts can't touch the app session.
      "Content-Security-Policy": "default-src 'none'; sandbox",
      "Cache-Control": "private, max-age=3600",
    },
  });
});

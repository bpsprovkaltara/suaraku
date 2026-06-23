import type { NextRequest } from "next/server";

import { created, requireSession, unwrap, withErrorMapping } from "@/interface-adapters/http";
import { ValidationError } from "@/core/errors";
import { resolveUploadTicketAttachmentUseCase } from "@/application/composition/tickets";

type Ctx = { params: Promise<{ kode: string }> };

// POST = upload lampiran (multipart). Owner atau petugas; diblokir jika DITUTUP.
export const POST = withErrorMapping(async (req: NextRequest, { params }: Ctx) => {
  const user = await requireSession();
  const { kode } = await params;

  const form = await req.formData();
  const raw = form.get("file");
  if (!(raw instanceof File)) {
    throw new ValidationError("Berkas wajib diunggah.");
  }

  const eventIdRaw = form.get("eventId");
  const eventId = typeof eventIdRaw === "string" && eventIdRaw.trim() ? eventIdRaw.trim() : null;

  const buffer = Buffer.from(await raw.arrayBuffer());
  const attachment = unwrap(
    await resolveUploadTicketAttachmentUseCase().execute(user, kode, {
      namaFile: raw.name,
      mime: raw.type || "application/octet-stream",
      size: raw.size,
      buffer,
      eventId,
    }),
  );

  return created(attachment);
});

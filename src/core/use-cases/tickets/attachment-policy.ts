export const MAX_ATTACHMENT_BYTES = 10 * 1024 * 1024;
export const MAX_ATTACHMENTS_PER_TICKET = 10;

export const ALLOWED_ATTACHMENT_MIMES = new Set([
  "image/jpeg",
  "image/png",
  "image/gif",
  "image/webp",
  "application/pdf",
  "application/msword",
  "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
  "application/vnd.ms-excel",
  "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
]);

export function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

export function validateAttachmentInput(file: {
  namaFile: string;
  mime: string;
  size: number;
}): string | null {
  if (!file.namaFile.trim()) return "Nama berkas tidak valid.";
  if (file.size <= 0) return "Berkas kosong.";
  if (file.size > MAX_ATTACHMENT_BYTES) {
    return `Ukuran berkas melebihi ${formatBytes(MAX_ATTACHMENT_BYTES)}.`;
  }
  if (!ALLOWED_ATTACHMENT_MIMES.has(file.mime)) {
    return "Tipe berkas tidak didukung. Gunakan foto (JPG/PNG) atau dokumen (PDF, Word, Excel).";
  }
  return null;
}

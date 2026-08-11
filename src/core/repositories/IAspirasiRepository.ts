import type { Aspirasi } from "@/core/entities/Aspirasi";
import type { PaginatedResult } from "@/core/repositories/ITicketRepository";

// ── Read models (CQRS-lite) ──────────────────────────────────────────────────

export type AspirasiRowDTO = {
  id: string;
  kode: string;
  judul: string;
  lokasi: string | null;
  voteCount: number;
  commentCount: number;
  createdAt: string;
  updatedAt: string;
  pelapor: { nama: string; inisial: string | null };
};

export type AspirasiAttachmentDTO = {
  id: string;
  namaFile: string;
  mime: string;
  size: number;
  createdAt: string;
  uploadedBy: { nama: string; inisial: string | null } | null;
};

export type AspirasiDetailDTO = AspirasiRowDTO & {
  deskripsi: string;
  pelaporId: string;
  attachments: AspirasiAttachmentDTO[];
};

// Lean context for mutation use cases — enough to authorise + run the window check.
export type AspirasiContext = {
  id: string;
  kode: string;
  pelaporId: string;
  createdAt: Date;
};

export type AspirasiAttachmentRecord = AspirasiAttachmentDTO & {
  path: string;
  aspirasiId: string;
  aspirasiKode: string;
};

export type AspirasiListFilter = {
  q?: string;
  page?: number;
  pageSize?: number;
  sort?: "terpopuler" | "terbaru";
  range?: "7" | "30" | "90";
};

export type CreateAspirasiDTO = {
  judul: string;
  deskripsi: string;
  lokasi: string | null;
  pelaporId: string;
};

export type UpdateAspirasiDTO = {
  judul: string;
  deskripsi: string;
  lokasi: string | null;
};

export type CreateAspirasiAttachmentDTO = {
  namaFile: string;
  path: string;
  mime: string;
  size: number;
  uploadedById: string;
};

export interface IAspirasiRepository {
  // writes
  create(data: CreateAspirasiDTO): Promise<Aspirasi>;
  findContextByKode(kode: string): Promise<AspirasiContext | null>;
  findContextById(id: string): Promise<AspirasiContext | null>;
  update(id: string, data: UpdateAspirasiDTO): Promise<Aspirasi>;
  delete(id: string): Promise<void>;
  addAttachment(aspirasiId: string, data: CreateAspirasiAttachmentDTO): Promise<AspirasiAttachmentDTO>;
  countAttachments(aspirasiId: string): Promise<number>;
  findAttachmentById(id: string): Promise<AspirasiAttachmentRecord | null>;

  // reads
  getDetailByKode(kode: string): Promise<AspirasiDetailDTO | null>;
  list(filter?: AspirasiListFilter): Promise<PaginatedResult<AspirasiRowDTO>>;
}

import type { AnonFeedback } from "@/core/entities/AnonFeedback";

export type CreateAnonFeedbackDTO = {
  isi: string;
  kategoriBebas?: string | null;
};

// Zero-knowledge recap — no id, no identity.
export type AnonFeedbackRecap = {
  masuk: number;
  perKategori: { kategori: string | null; n: number }[];
  entri: { isi: string; kategoriBebas: string | null; createdAt: Date }[];
};

export interface IAnonFeedbackRepository {
  // Implementations MUST persist no identifying data and round createdAt to date.
  create(data: CreateAnonFeedbackDTO): Promise<AnonFeedback>;
  list(): Promise<AnonFeedback[]>;
  recap(range: { start: Date; end: Date }): Promise<AnonFeedbackRecap>;
}

import type { AnonFeedback } from "@/core/entities/AnonFeedback";

export type CreateAnonFeedbackDTO = {
  isi: string;
  kategoriBebas?: string | null;
};

export interface IAnonFeedbackRepository {
  // Implementations MUST persist no identifying data and round createdAt to date.
  create(data: CreateAnonFeedbackDTO): Promise<AnonFeedback>;
  list(): Promise<AnonFeedback[]>;
}

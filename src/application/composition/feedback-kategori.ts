import { CreateFeedbackKategori } from "@/core/use-cases/feedback-kategori/CreateFeedbackKategori";
import { DeleteFeedbackKategori } from "@/core/use-cases/feedback-kategori/DeleteFeedbackKategori";
import { GetFeedbackKategori } from "@/core/use-cases/feedback-kategori/GetFeedbackKategori";
import { ListFeedbackKategori } from "@/core/use-cases/feedback-kategori/ListFeedbackKategori";
import { UpdateFeedbackKategori } from "@/core/use-cases/feedback-kategori/UpdateFeedbackKategori";
import { PrismaFeedbackKategoriRepository } from "@/infrastructure/database/repositories/PrismaFeedbackKategoriRepository";

const repo = () => new PrismaFeedbackKategoriRepository();

export const resolveCreateFeedbackKategoriUseCase = () => new CreateFeedbackKategori(repo());
export const resolveGetFeedbackKategoriUseCase = () => new GetFeedbackKategori(repo());
export const resolveListFeedbackKategoriUseCase = () => new ListFeedbackKategori(repo());
export const resolveUpdateFeedbackKategoriUseCase = () => new UpdateFeedbackKategori(repo());
export const resolveDeleteFeedbackKategoriUseCase = () => new DeleteFeedbackKategori(repo());

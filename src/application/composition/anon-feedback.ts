import { GetFeedbackReport } from "@/core/use-cases/anon-feedback/GetFeedbackReport";
import { ListAnonFeedback } from "@/core/use-cases/anon-feedback/ListAnonFeedback";
import { SubmitAnonFeedback } from "@/core/use-cases/anon-feedback/SubmitAnonFeedback";
import { PrismaAnonFeedbackRepository } from "@/infrastructure/database/repositories/PrismaAnonFeedbackRepository";

const repo = () => new PrismaAnonFeedbackRepository();

export const resolveSubmitAnonFeedbackUseCase = () => new SubmitAnonFeedback(repo());
export const resolveListAnonFeedbackUseCase = () => new ListAnonFeedback(repo());
export const resolveGetFeedbackReportUseCase = () => new GetFeedbackReport(repo());

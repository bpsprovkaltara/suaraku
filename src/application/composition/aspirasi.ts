import { CreateAspirasi } from "@/core/use-cases/aspirasi/CreateAspirasi";
import { DeleteAspirasi } from "@/core/use-cases/aspirasi/DeleteAspirasi";
import { GetAspirasiAttachment } from "@/core/use-cases/aspirasi/GetAspirasiAttachment";
import { GetAspirasiDetail } from "@/core/use-cases/aspirasi/GetAspirasiDetail";
import { ListAspirasi } from "@/core/use-cases/aspirasi/ListAspirasi";
import { UpdateAspirasi } from "@/core/use-cases/aspirasi/UpdateAspirasi";
import { UploadAspirasiAttachment } from "@/core/use-cases/aspirasi/UploadAspirasiAttachment";
import { PrismaAspirasiRepository } from "@/infrastructure/database/repositories/PrismaAspirasiRepository";
import { LocalFileStorage } from "@/infrastructure/storage/LocalFileStorage";

const repo = () => new PrismaAspirasiRepository();
let storage: LocalFileStorage | null = null;
const fileStorage = () => {
  if (!storage) storage = new LocalFileStorage();
  return storage;
};

export const resolveCreateAspirasiUseCase = () => new CreateAspirasi(repo());
export const resolveGetAspirasiDetailUseCase = () => new GetAspirasiDetail(repo());
export const resolveListAspirasiUseCase = () => new ListAspirasi(repo());
export const resolveUpdateAspirasiUseCase = () => new UpdateAspirasi(repo());
export const resolveDeleteAspirasiUseCase = () => new DeleteAspirasi(repo());
export const resolveUploadAspirasiAttachmentUseCase = () =>
  new UploadAspirasiAttachment(repo(), fileStorage());
export const resolveGetAspirasiAttachmentUseCase = () =>
  new GetAspirasiAttachment(repo(), fileStorage());

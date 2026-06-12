// Composition root for the Bidang domain — wires the Prisma repository into
// each use case. Route handlers / actions call these factories; they never
// instantiate a repository directly.

import { CreateBidang } from "@/core/use-cases/bidang/CreateBidang";
import { DeleteBidang } from "@/core/use-cases/bidang/DeleteBidang";
import { GetBidang } from "@/core/use-cases/bidang/GetBidang";
import { ListBidang } from "@/core/use-cases/bidang/ListBidang";
import { UpdateBidang } from "@/core/use-cases/bidang/UpdateBidang";
import { PrismaBidangRepository } from "@/infrastructure/database/repositories/PrismaBidangRepository";

function repo() {
  return new PrismaBidangRepository();
}

export const resolveCreateBidangUseCase = () => new CreateBidang(repo());
export const resolveGetBidangUseCase = () => new GetBidang(repo());
export const resolveListBidangUseCase = () => new ListBidang(repo());
export const resolveUpdateBidangUseCase = () => new UpdateBidang(repo());
export const resolveDeleteBidangUseCase = () => new DeleteBidang(repo());

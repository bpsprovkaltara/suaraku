import { CreateKategori } from "@/core/use-cases/kategori/CreateKategori";
import { DeleteKategori } from "@/core/use-cases/kategori/DeleteKategori";
import { GetKategori } from "@/core/use-cases/kategori/GetKategori";
import { ListKategori } from "@/core/use-cases/kategori/ListKategori";
import { ListKategoriFilterOptions } from "@/core/use-cases/kategori/ListKategoriFilterOptions";
import { ListKategoriOptions } from "@/core/use-cases/kategori/ListKategoriOptions";
import { UpdateKategori } from "@/core/use-cases/kategori/UpdateKategori";
import { PrismaBidangRepository } from "@/infrastructure/database/repositories/PrismaBidangRepository";
import { PrismaKategoriRepository } from "@/infrastructure/database/repositories/PrismaKategoriRepository";

const repo = () => new PrismaKategoriRepository();
const bidangRepo = () => new PrismaBidangRepository();

export const resolveCreateKategoriUseCase = () => new CreateKategori(repo(), bidangRepo());
export const resolveGetKategoriUseCase = () => new GetKategori(repo());
export const resolveListKategoriUseCase = () => new ListKategori(repo());
export const resolveUpdateKategoriUseCase = () => new UpdateKategori(repo(), bidangRepo());
export const resolveDeleteKategoriUseCase = () => new DeleteKategori(repo());
export const resolveListKategoriOptionsUseCase = () => new ListKategoriOptions(repo());
export const resolveListKategoriFilterOptionsUseCase = () => new ListKategoriFilterOptions(repo());

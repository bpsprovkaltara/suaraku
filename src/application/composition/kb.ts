import { CreateKbArticle } from "@/core/use-cases/kb/CreateKbArticle";
import { DeleteKbArticle } from "@/core/use-cases/kb/DeleteKbArticle";
import { GetKbArticle } from "@/core/use-cases/kb/GetKbArticle";
import { ListKbArticles } from "@/core/use-cases/kb/ListKbArticles";
import { UpdateKbArticle } from "@/core/use-cases/kb/UpdateKbArticle";
import { PrismaKategoriRepository } from "@/infrastructure/database/repositories/PrismaKategoriRepository";
import { PrismaKbArticleRepository } from "@/infrastructure/database/repositories/PrismaKbArticleRepository";

const repo = () => new PrismaKbArticleRepository();
const kategoriRepo = () => new PrismaKategoriRepository();

export const resolveCreateKbArticleUseCase = () => new CreateKbArticle(repo(), kategoriRepo());
export const resolveGetKbArticleUseCase = () => new GetKbArticle(repo());
export const resolveListKbArticlesUseCase = () => new ListKbArticles(repo());
export const resolveUpdateKbArticleUseCase = () => new UpdateKbArticle(repo());
export const resolveDeleteKbArticleUseCase = () => new DeleteKbArticle(repo());

import { CreateUser } from "@/core/use-cases/users/CreateUser";
import { DeactivateUser } from "@/core/use-cases/users/DeactivateUser";
import { GetUser } from "@/core/use-cases/users/GetUser";
import { ListUsers } from "@/core/use-cases/users/ListUsers";
import { UpdateUser } from "@/core/use-cases/users/UpdateUser";
import { BcryptPasswordHasher } from "@/infrastructure/auth/BcryptPasswordHasher";
import { PrismaBidangRepository } from "@/infrastructure/database/repositories/PrismaBidangRepository";
import { PrismaUserRepository } from "@/infrastructure/database/repositories/PrismaUserRepository";

const repo = () => new PrismaUserRepository();
const hasher = () => new BcryptPasswordHasher();
const bidangRepo = () => new PrismaBidangRepository();

export const resolveCreateUserUseCase = () => new CreateUser(repo(), hasher(), bidangRepo());
export const resolveGetUserUseCase = () => new GetUser(repo());
export const resolveListUsersUseCase = () => new ListUsers(repo());
export const resolveUpdateUserUseCase = () => new UpdateUser(repo(), hasher(), bidangRepo());
export const resolveDeactivateUserUseCase = () => new DeactivateUser(repo());

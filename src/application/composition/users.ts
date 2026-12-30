import { BulkResetPasswords } from "@/core/use-cases/users/BulkResetPasswords";
import { ChangePassword } from "@/core/use-cases/users/ChangePassword";
import { CreateUser } from "@/core/use-cases/users/CreateUser";
import { DeactivateUser } from "@/core/use-cases/users/DeactivateUser";
import { GetUser } from "@/core/use-cases/users/GetUser";
import { ListUsers } from "@/core/use-cases/users/ListUsers";
import { RegisterVoter } from "@/core/use-cases/users/RegisterVoter";
import { UpdateUser } from "@/core/use-cases/users/UpdateUser";
import { BcryptPasswordHasher } from "@/infrastructure/auth/BcryptPasswordHasher";
import { PrismaBidangRepository } from "@/infrastructure/database/repositories/PrismaBidangRepository";
import { PrismaUserRepository } from "@/infrastructure/database/repositories/PrismaUserRepository";
import { PrismaVotingRepository } from "@/infrastructure/database/repositories/PrismaVotingRepository";
import { PrismaWaNotificationRepository } from "@/infrastructure/database/repositories/PrismaWaNotificationRepository";
import { ReminderNotifier } from "@/infrastructure/notifications/ReminderNotifier";
import { isMenaraReadOnly } from "@/shared/config/menara-feature";

const repo = () => new PrismaUserRepository();
const hasher = () => new BcryptPasswordHasher();
const bidangRepo = () => new PrismaBidangRepository();

export const resolveCreateUserUseCase = (users = repo()) => new CreateUser(users, hasher(), bidangRepo());
export const resolveRegisterVoterUseCase = () =>
  new RegisterVoter(repo(), hasher(), new PrismaVotingRepository());
export const resolveGetUserUseCase = () => new GetUser(repo());
export const resolveListUsersUseCase = () => new ListUsers(repo());
export const resolveUpdateUserUseCase = () =>
  new UpdateUser(repo(), hasher(), bidangRepo(), isMenaraReadOnly);
export const resolveDeactivateUserUseCase = () => new DeactivateUser(repo());
export const resolveChangePasswordUseCase = () => new ChangePassword(repo(), hasher());
export const resolveBulkResetPasswordsUseCase = () =>
  new BulkResetPasswords(
    repo(),
    hasher(),
    new PrismaWaNotificationRepository(),
    new ReminderNotifier(),
    process.env.APP_PUBLIC_URL ?? process.env.NEXTAUTH_URL ?? "",
  );

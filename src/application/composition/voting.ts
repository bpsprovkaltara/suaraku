import { CastBallot } from "@/core/use-cases/voting/CastBallot";
import { CreateVoting } from "@/core/use-cases/voting/CreateVoting";
import { DeleteVoting } from "@/core/use-cases/voting/DeleteVoting";
import { ForceCloseVoting } from "@/core/use-cases/voting/ForceCloseVoting";
import { GetVoting } from "@/core/use-cases/voting/GetVoting";
import { GetVotingKategoriUntukEdit } from "@/core/use-cases/voting/GetVotingKategoriUntukEdit";
import { GetVotingParticipation } from "@/core/use-cases/voting/GetVotingParticipation";
import { ListVoting } from "@/core/use-cases/voting/ListVoting";
import { ResolveShareToken } from "@/core/use-cases/voting/ResolveShareToken";
import { UpdateVoting } from "@/core/use-cases/voting/UpdateVoting";
import { PrismaVotingRepository } from "@/infrastructure/database/repositories/PrismaVotingRepository";

const repo = () => new PrismaVotingRepository();

export const resolveCreateVotingUseCase = () => new CreateVoting(repo());
export const resolveUpdateVotingUseCase = () => new UpdateVoting(repo());
export const resolveForceCloseVotingUseCase = () => new ForceCloseVoting(repo());
export const resolveDeleteVotingUseCase = () => new DeleteVoting(repo());
export const resolveListVotingUseCase = () => new ListVoting(repo());
export const resolveGetVotingUseCase = () => new GetVoting(repo());
export const resolveCastBallotUseCase = () => new CastBallot(repo());
export const resolveGetVotingParticipationUseCase = () => new GetVotingParticipation(repo());
export const resolveGetVotingKategoriUntukEditUseCase = () => new GetVotingKategoriUntukEdit(repo());
export const resolveResolveShareTokenUseCase = () => new ResolveShareToken(repo());
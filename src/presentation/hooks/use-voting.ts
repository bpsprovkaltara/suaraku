"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";

import type {
	PartisipasiView,
	VotingDetailDTO,
	VotingKategoriEditDTO,
	VotingRingkasDTO,
} from "@/core/repositories/IVotingRepository";
import { api } from "@/presentation/lib/api-client";
import type {
	CreateVotingInput,
	UpdateVotingInput,
} from "@/shared/validations/voting.validation";

export type {
	PartisipasiView,
	VotingDetailDTO,
	VotingKategoriEditDTO,
	VotingRingkasDTO,
};

const KEY = ["voting"] as const;

export function useVotingList() {
	return useQuery({
		queryKey: KEY,
		queryFn: () => api.get<VotingRingkasDTO[]>("/voting"),
	});
}

export function useVoting(id: string | undefined) {
	return useQuery({
		queryKey: [...KEY, id],
		queryFn: () => api.get<VotingDetailDTO>(`/voting/${id}`),
		enabled: !!id,
	});
}

export function useVotingPartisipasi(id: string | undefined, enabled = true) {
	return useQuery({
		queryKey: [...KEY, id, "partisipasi"],
		queryFn: () => api.get<PartisipasiView>(`/voting/${id}/partisipasi`),
		enabled: !!id && enabled,
	});
}

export function useVotingKategoriUntukEdit(
	id: string | undefined,
	enabled: boolean,
) {
	return useQuery({
		queryKey: [...KEY, id, "kategori-edit"],
		queryFn: () => api.get<VotingKategoriEditDTO[]>(`/voting/${id}/kategori-edit`),
		enabled: !!id && enabled,
	});
}

export function useCreateVoting() {
	const qc = useQueryClient();
	return useMutation({
		mutationFn: (input: CreateVotingInput) => api.post("/voting", input),
		onSuccess: () => qc.invalidateQueries({ queryKey: KEY }),
	});
}

export function useUpdateVoting(id: string) {
	const qc = useQueryClient();
	return useMutation({
		mutationFn: (input: UpdateVotingInput) => api.patch(`/voting/${id}`, input),
		onSuccess: () => qc.invalidateQueries({ queryKey: KEY }),
	});
}

export function useDeleteVoting() {
	const qc = useQueryClient();
	return useMutation({
		mutationFn: (id: string) => api.delete(`/voting/${id}`),
		onSuccess: () => qc.invalidateQueries({ queryKey: KEY }),
	});
}

export function useForceCloseVoting(id: string) {
	const qc = useQueryClient();
	return useMutation({
		mutationFn: () => api.post(`/voting/${id}/tutup-paksa`),
		onSuccess: () => qc.invalidateQueries({ queryKey: KEY }),
	});
}

export function useCastBallot(votingId: string) {
	const qc = useQueryClient();
	return useMutation({
		mutationFn: ({
			kategoriId,
			kandidatIds,
		}: {
			kategoriId: string;
			kandidatIds: string[];
		}) =>
			api.put(`/voting/${votingId}/kategori/${kategoriId}/suara`, {
				kandidatIds,
			}),
		onSuccess: () => qc.invalidateQueries({ queryKey: [...KEY, votingId] }),
	});
}

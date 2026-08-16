import type { NextRequest } from "next/server";

import {
	noContent,
	ok,
	parseBody,
	requireRoles,
	requireSession,
	unwrap,
	withErrorMapping,
} from "@/interface-adapters/http";
import {
	resolveDeleteVotingUseCase,
	resolveGetVotingUseCase,
	resolveUpdateVotingUseCase,
} from "@/application/composition/voting";
import { updateVotingSchema } from "@/shared/validations/voting.validation";

type Ctx = { params: Promise<{ id: string }> };

export const GET = withErrorMapping(
	async (_req: NextRequest, { params }: Ctx) => {
		const user = await requireSession();
		const { id } = await params;
		const result = await resolveGetVotingUseCase().execute(user, id);
		return ok(unwrap(result));
	},
);

export const PATCH = withErrorMapping(
	async (req: NextRequest, { params }: Ctx) => {
		const user = await requireSession();
		requireRoles(user, "SUPERADMIN");
		const { id } = await params;
		const data = await parseBody(req, updateVotingSchema);
		const result = await resolveUpdateVotingUseCase().execute(id, {
			judul: data.judul,
			deskripsi: data.deskripsi,
			mulaiPada: data.mulaiPada,
			berakhirPada: data.berakhirPada,
			kategori: data.kategori?.map((k) => ({
				id: k.id,
				label: k.label,
				deskripsi: k.deskripsi ?? null,
				minPilih: k.minPilih,
				maxPilih: k.maxPilih,
				urutan: k.urutan,
				kandidatIds: k.kandidatIds,
			})),
			konfirmasiHapusKandidatBersuara: data.konfirmasiHapusKandidatBersuara,
		});
		return ok(unwrap(result).toJSON());
	},
);

export const DELETE = withErrorMapping(
	async (_req: NextRequest, { params }: Ctx) => {
		const user = await requireSession();
		requireRoles(user, "SUPERADMIN");
		const { id } = await params;
		unwrap(await resolveDeleteVotingUseCase().execute(id));
		return noContent();
	},
);

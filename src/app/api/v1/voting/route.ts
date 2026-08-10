import type { NextRequest } from "next/server";

import {
	created,
	ok,
	parseBody,
	requireRoles,
	requireSession,
	unwrap,
	withErrorMapping,
} from "@/interface-adapters/http";
import {
	resolveCreateVotingUseCase,
	resolveListVotingUseCase,
} from "@/application/composition/voting";
import { createVotingSchema } from "@/shared/validations/voting.validation";

export const GET = withErrorMapping(async (_req: NextRequest) => {
	await requireSession();
	const result = await resolveListVotingUseCase().execute();
	return ok(unwrap(result));
});

export const POST = withErrorMapping(async (req: NextRequest) => {
	const session = await requireSession();
	requireRoles(session, "SUPERADMIN");
	const data = await parseBody(req, createVotingSchema);
	const result = await resolveCreateVotingUseCase().execute({
		judul: data.judul,
		deskripsi: data.deskripsi ?? null,
		mulaiPada: data.mulaiPada,
		berakhirPada: data.berakhirPada,
		kategori: data.kategori.map((k) => ({
			label: k.label,
			deskripsi: k.deskripsi ?? null,
			minPilih: k.minPilih,
			maxPilih: k.maxPilih,
			urutan: k.urutan,
			kandidatIds: k.kandidatIds,
		})),
	});
	return created(unwrap(result).toJSON());
});

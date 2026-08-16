import type { NextRequest } from "next/server";

import {
	ok,
	requireRoles,
	requireSession,
	unwrap,
	withErrorMapping,
} from "@/interface-adapters/http";
import { resolveGetVotingKategoriUntukEditUseCase } from "@/application/composition/voting";

type Ctx = { params: Promise<{ id: string }> };

export const GET = withErrorMapping(
	async (_req: NextRequest, { params }: Ctx) => {
		const user = await requireSession();
		requireRoles(user, "SUPERADMIN");
		const { id } = await params;
		const result = await resolveGetVotingKategoriUntukEditUseCase().execute(id);
		return ok(unwrap(result));
	},
);

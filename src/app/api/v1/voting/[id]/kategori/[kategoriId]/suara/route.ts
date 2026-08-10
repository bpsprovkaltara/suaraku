import type { NextRequest } from "next/server";

import {
	noContent,
	parseBody,
	requireSession,
	unwrap,
	withErrorMapping,
} from "@/interface-adapters/http";
import { resolveCastBallotUseCase } from "@/application/composition/voting";
import { castBallotSchema } from "@/shared/validations/voting.validation";

type Ctx = { params: Promise<{ id: string; kategoriId: string }> };

// PUT, bukan POST: surat suara selalu menggantikan yang sebelumnya.
export const PUT = withErrorMapping(
	async (req: NextRequest, { params }: Ctx) => {
		const user = await requireSession();
		const { kategoriId } = await params;
		const { kandidatIds } = await parseBody(req, castBallotSchema);
		unwrap(
			await resolveCastBallotUseCase().execute(user, kategoriId, kandidatIds),
		);
		return noContent();
	},
);

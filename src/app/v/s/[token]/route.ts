import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";

import { resolveResolveShareTokenUseCase } from "@/application/composition/voting";
import { unwrap, withErrorMapping } from "@/interface-adapters/http";

type Ctx = { params: Promise<{ token: string }> };

// Link shareable /v/s/<token> → /voting/<id>. Tetap ter-autentikasi: route ini
// bukan bagian dari PUBLIC_PREFIXES, jadi proxy mengarahkan ke login lebih dulu
// bila pemohon belum masuk. Tidak membuka akses baru — semua pegawai yang login
// sudah dapat melihat semua voting.
export const GET = withErrorMapping(
	async (req: NextRequest, { params }: Ctx) => {
		const { token } = await params;
		const { id } = unwrap(
			await resolveResolveShareTokenUseCase().execute(token),
		);
		return NextResponse.redirect(new URL(`/voting/${id}`, req.url));
	},
);

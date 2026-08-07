import { redirect } from "next/navigation";
import { z } from "zod";

import { requireRole } from "@/application/auth/session";
import { resolveGetFeedbackReportUseCase } from "@/application/composition/anon-feedback";
import { unwrap } from "@/interface-adapters/http";
import { AutoPrint } from "@/app/(print)/_components/auto-print";
import { FeedbackPrintReport } from "./print-report";

const querySchema = z.object({
	bulan: z.coerce.number().int().min(0).max(11),
	tahun: z.coerce.number().int().min(2020).max(2100),
});

export const dynamic = "force-dynamic";

export default async function FeedbackPrintPage({
	searchParams,
}: {
	searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
	await requireRole("SUPERADMIN");
	const sp = await searchParams;
	const parsed = querySchema.safeParse(
		Object.fromEntries(
			Object.entries(sp).map(([k, v]) => [k, Array.isArray(v) ? v[0] : v]),
		),
	);
	if (!parsed.success) redirect("/laporan");

	const result = await resolveGetFeedbackReportUseCase().execute({
		bulan: parsed.data.bulan,
		tahun: parsed.data.tahun,
	});

	if (!result.ok) redirect("/laporan");

	return (
		<>
			<FeedbackPrintReport data={unwrap(result)} />
			<AutoPrint />
		</>
	);
}

import { redirect } from "next/navigation";
import { z } from "zod";

import { requireRole } from "@/application/auth/session";
import { resolveGetMonthlyReportUseCase } from "@/application/composition/tickets";
import { inboxScopeFor } from "@/core/use-cases/tickets/ticket-authorization";
import { unwrap } from "@/interface-adapters/http";
import { AutoPrint } from "@/app/(print)/_components/auto-print";
import { TicketPrintReport } from "./print-report";

const querySchema = z
	.object({
		bulan: z.coerce.number().int().min(0).max(11).optional(),
		tahun: z.coerce.number().int().min(2020).max(2100).optional(),
	})
	.refine((d) => (d.bulan !== undefined) === (d.tahun !== undefined), {
		message: "bulan dan tahun harus diberikan bersamaan.",
	});

export const dynamic = "force-dynamic";

export default async function TicketPrintPage({
	searchParams,
}: {
	searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
	const user = await requireRole("SUPERADMIN", "PIMPINAN");
	const sp = await searchParams;
	const parsed = querySchema.safeParse(
		Object.fromEntries(
			Object.entries(sp).map(([k, v]) => [k, Array.isArray(v) ? v[0] : v]),
		),
	);
	const opts =
		parsed.success &&
		parsed.data.bulan !== undefined &&
		parsed.data.tahun !== undefined
			? { bulan: parsed.data.bulan, tahun: parsed.data.tahun }
			: undefined;

	const result = await resolveGetMonthlyReportUseCase().execute(
		inboxScopeFor({
			id: user.id,
			role: user.role,
			bidangId: user.bidangId ?? null,
		}),
		opts,
	);

	if (!result.ok) redirect("/laporan");

	return (
		<>
			<TicketPrintReport data={unwrap(result)} />
			<AutoPrint />
		</>
	);
}

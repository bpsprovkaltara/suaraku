import { requireUser } from "@/application/auth/session";

import { VotingDetail } from "./voting-detail";

export default async function VotingDetailPage({
	params,
}: {
	params: Promise<{ id: string }>;
}) {
	const user = await requireUser();
	const { id } = await params;
	return (
		<VotingDetail votingId={id} isSuperadmin={user.role === "SUPERADMIN"} />
	);
}

import { requireUser } from "@/application/auth/session";

import { VotingList } from "./voting-list";

export default async function VotingPage() {
	const user = await requireUser();
	return <VotingList isSuperadmin={user.role === "SUPERADMIN"} />;
}

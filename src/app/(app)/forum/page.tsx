import { requireUser } from "@/application/auth/session";
import { PublicBoard } from "./public-board";

export default async function ForumPage() {
  await requireUser();
  return <PublicBoard />;
}

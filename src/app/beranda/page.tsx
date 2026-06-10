import { redirect } from "next/navigation";

import { requireUser } from "@/application/auth/session";
import { roleHome } from "@/application/rbac/home";

// Neutral post-login landing: bounce each user to their role's home screen.
export default async function Beranda() {
  const user = await requireUser();
  redirect(roleHome(user.role));
}

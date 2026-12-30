import { resolveGetUserUseCase } from "@/application/composition/users";
import { auth } from "@/infrastructure/auth/auth";
import { isOk } from "@/shared-kernel/result";

/**
 * Sesi untuk halaman /login, diperiksa ke database. JWT masih terbaca setelah akunnya
 * dinonaktifkan, jadi mengalihkan ke beranda hanya dari `auth()` memicu loop pengalihan.
 */
export async function getLoginSession() {
  const session = await auth();
  if (!session) return { user: null, inactive: false };
  // Sesi tanpa user berarti "InactiveUser" (lihat authConfig.callbacks.session).
  const found = session.user && (await resolveGetUserUseCase().execute(session.user.id));
  return found && isOk(found) && found.value.aktif
    ? { user: session.user, inactive: false }
    : { user: null, inactive: true };
}

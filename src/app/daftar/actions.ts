"use server";

import { AuthError } from "next-auth";

import { resolveRegisterVoterUseCase } from "@/application/composition/users";
import { signIn } from "@/infrastructure/auth/auth";
import { isLocked, recordFailure, recordSuccess } from "@/infrastructure/auth/login-rate-limit";
import { sanitizeInternalPath } from "@/shared/validations/internal-path.validation";
import { registrasiSchema } from "@/shared/validations/registrasi.validation";
import { isErr } from "@/shared-kernel/result";

export type DaftarState = { error: string | null };

export async function daftarAction(
  _prev: DaftarState,
  formData: FormData,
): Promise<DaftarState> {
  const next = formData.get("next")?.toString() ?? "";

  // /daftar bisa diakses siapa pun (bukan cuma lewat share-link voting) —
  // hanya izinkan redirect relatif internal (cegah open-redirect via //host),
  // pola identik src/app/login/actions.ts. Tanpa next yang valid, jatuh ke
  // /beranda.
  const redirectTo = sanitizeInternalPath(next) ?? "/beranda";

  const parsed = registrasiSchema.safeParse({
    nama: formData.get("nama")?.toString() ?? "",
    email: formData.get("email")?.toString() ?? "",
    nomorWa: formData.get("nomorWa")?.toString() ?? "",
    jenisKelamin: formData.get("jenisKelamin")?.toString() ?? "",
  });
  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Data yang diisi belum valid." };
  }

  // Throttle percobaan pendaftaran per email. Prefix "daftar:" memisahkan key
  // ini dari throttle login berbasis username di tabel LoginThrottle yang sama.
  const throttleKey = `daftar:${parsed.data.email.trim().toLowerCase()}`;
  if (await isLocked(throttleKey)) {
    return { error: "Terlalu banyak percobaan. Coba lagi dalam beberapa menit." };
  }

  const result = await resolveRegisterVoterUseCase().execute(parsed.data);
  if (isErr(result)) {
    await recordFailure(throttleKey);
    return { error: result.error.message };
  }
  await recordSuccess(throttleKey);

  try {
    await signIn("credentials", {
      username: result.value.username,
      password: result.value.password,
      redirectTo,
    });
  } catch (error) {
    if (error instanceof AuthError) {
      return {
        error: "Pendaftaran berhasil, tetapi gagal masuk otomatis. Muat ulang halaman ini.",
      };
    }
    throw error; // re-throw NEXT_REDIRECT control-flow signal
  }
  return { error: null };
}

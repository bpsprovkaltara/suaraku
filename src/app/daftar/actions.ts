"use server";

import { AuthError } from "next-auth";

import { resolveRegisterVoterUseCase } from "@/application/composition/users";
import { signIn } from "@/infrastructure/auth/auth";
import { isLocked, recordFailure, recordSuccess } from "@/infrastructure/auth/login-rate-limit";
import { registrasiSchema } from "@/shared/validations/registrasi.validation";
import { isErr } from "@/shared-kernel/result";

export type DaftarState = { error: string | null };

function optionalField(formData: FormData, key: string): string | undefined {
  const raw = formData.get(key)?.toString().trim();
  return raw ? raw : undefined;
}

export async function daftarAction(
  _prev: DaftarState,
  formData: FormData,
): Promise<DaftarState> {
  const next = formData.get("next")?.toString() ?? "";
  // Hanya izinkan redirect relatif internal (cegah open-redirect via //host) —
  // pola identik src/app/login/actions.ts.
  const redirectTo = next.startsWith("/") && !next.startsWith("//") ? next : "/beranda";

  const parsed = registrasiSchema.safeParse({
    nama: formData.get("nama")?.toString() ?? "",
    email: formData.get("email")?.toString() ?? "",
    nomorWa: formData.get("nomorWa")?.toString() ?? "",
    nip: optionalField(formData, "nip"),
    nipBps: optionalField(formData, "nipBps"),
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

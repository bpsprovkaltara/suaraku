"use server";

import { AuthError } from "next-auth";

import { signIn } from "@/infrastructure/auth/auth";
import { sanitizeInternalPath } from "@/shared/validations/internal-path.validation";

export type LoginState = { error: string | null };

export async function loginAction(
  _prev: LoginState,
  formData: FormData,
): Promise<LoginState> {
  const username = formData.get("username")?.toString() ?? "";
  const password = formData.get("password")?.toString() ?? "";
  const next = formData.get("next")?.toString() ?? "";

  const redirectTo = sanitizeInternalPath(next) ?? "/beranda";

  try {
    await signIn("credentials", { username, password, redirectTo });
  } catch (error) {
    if (error instanceof AuthError) {
      return { error: "Username atau kata sandi salah." };
    }
    throw error; // re-throw NEXT_REDIRECT control-flow signal
  }
  return { error: null };
}

"use client";

import { useActionState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import {
  Alert,
  AlertDescription,
} from "@/presentation/components/ui/alert";
import { Button } from "@/presentation/components/ui/button";
import { Input } from "@/presentation/components/ui/input";
import { Label } from "@/presentation/components/ui/label";
import { LinkButton } from "@/presentation/components/ui/link-button";

import { loginAction, type LoginState } from "./actions";
import { ALERT_IN } from "@/presentation/lib/motion-classes";

const INITIAL: LoginState = { error: null };

export function LoginForm() {
  const params = useSearchParams();
  const next = params.get("next") ?? "";
  const [state, action, pending] = useActionState(loginAction, INITIAL);

  return (
    <div className="t-login__card">
      <h1>Masuk ke Suaraku</h1>
      <p className="sub">
        Gunakan akun internal BPS Provinsi Kalimantan Utara.
      </p>

      {state.error && (
        <Alert variant="danger" showIcon className={`mb-4 ${ALERT_IN}`}>
          <AlertDescription>{state.error}</AlertDescription>
        </Alert>
      )}

      <form action={action} className="flex flex-col gap-4">
        <input type="hidden" name="next" value={next} />

        <div className="flex flex-col gap-1.5">
          <Label className="text-sm" htmlFor="username">Username</Label>
          <Input
            id="username"
            name="username"
            autoComplete="username"
            autoCapitalize="none"
            spellCheck={false}
            placeholder="mis. ahmad"
            required
          />
        </div>

        <div className="flex flex-col gap-1.5">
          <Label className="text-sm" htmlFor="password">Kata sandi</Label>
          <Input
            id="password"
            name="password"
            type="password"
            autoComplete="current-password"
            placeholder="••••••••"
            required
          />
        </div>

        <Button type="submit" loading={pending} className="mt-1 w-full">
          Masuk
        </Button>

        <p className="sub text-center">
          Belum punya akun?{" "}
          <LinkButton asChild variant="link" size="sm" className="h-auto px-0">
            <Link href={`/daftar?next=${encodeURIComponent(next)}`}>
              Daftar di sini
            </Link>
          </LinkButton>
        </p>
      </form>
    </div>
  );
}

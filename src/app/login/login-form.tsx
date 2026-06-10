"use client";

import { useActionState } from "react";
import { useSearchParams } from "next/navigation";
import {
  Alert,
  AlertDescription,
  Button,
  Input,
  Label,
} from "@bpsprovkaltara/design-system";

import { loginAction, type LoginState } from "./actions";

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
        <Alert variant="danger" showIcon className="mb-4">
          <AlertDescription>{state.error}</AlertDescription>
        </Alert>
      )}

      <form action={action} className="flex flex-col gap-4">
        <input type="hidden" name="next" value={next} />

        <div className="flex flex-col gap-1.5">
          <Label htmlFor="username">Username</Label>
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
          <Label htmlFor="password">Kata sandi</Label>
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
      </form>

      <p className="mt-5 text-xs text-[hsl(var(--content-tertiary))] leading-relaxed">
        Demo: <code>ahmad</code> (pegawai) · <code>dewi</code> (admin) ·{" "}
        <code>rizky</code> (super admin) · <code>hardiansyah</code> (pimpinan).
        Kata sandi semua akun: <code>suaraku123</code>.
      </p>
    </div>
  );
}

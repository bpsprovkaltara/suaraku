"use client";

import { useActionState, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import {
  Alert,
  AlertDescription,
} from "@/presentation/components/ui/alert";
import { Button } from "@/presentation/components/ui/button";
import { Input } from "@/presentation/components/ui/input";
import { Label } from "@/presentation/components/ui/label";
import { Icon } from "@/presentation/components/icon";

import { loginAction, type LoginState } from "./actions";
import { ALERT_IN } from "@/presentation/lib/motion-classes";

const INITIAL: LoginState = { error: null };

/** Kolom bergaris bawah seperti kolom tulis di halaman depan. */
const field =
  "h-12 rounded-none border-0 border-b-2 border-white/50 px-0 text-lg text-white shadow-none placeholder:text-foam/70 hover:border-white focus-visible:border-voice focus-visible:ring-0 focus-visible:ring-offset-0 focus-visible:outline-none!";

/** `notice`: pesan dari server, mis. akun tidak layak. Galat formulir menggantikannya. */
export function LoginForm({ notice = null }: { notice?: string | null }) {
  const params = useSearchParams();
  const next = params.get("next") ?? "";
  const [state, action, pending] = useActionState(loginAction, INITIAL);
  const [shown, setShown] = useState(false);
  const message = state.error ?? notice;

  return (
    <>
      <h1 className="text-[clamp(2.5rem,3.6vw,3.25rem)] leading-[1.03] font-light tracking-[-0.04em]">Masuk ke Suaraku</h1>
      <p className="mt-4 mb-0 text-base text-foam">
        Gunakan akun internal BPS Provinsi Kalimantan Utara.
      </p>

      {message && (
        <Alert
          variant="danger"
          showIcon
          className={`mt-7 border-white/25 bg-white/10 text-white [&>svg]:text-voice ${ALERT_IN}`}
        >
          <AlertDescription className="text-base leading-snug text-white">{message}</AlertDescription>
        </Alert>
      )}

      <form action={action} className="mt-9 flex flex-col gap-7">
        <input type="hidden" name="next" value={next} />

        <div>
          <Label className="text-base font-normal text-foam" htmlFor="username">Username</Label>
          <Input
            id="username"
            name="username"
            autoComplete="username"
            autoCapitalize="none"
            spellCheck={false}
            placeholder="mis. ahmad"
            required
            className={field}
          />
        </div>

        <div>
          <Label className="text-base font-normal text-foam" htmlFor="password">Kata sandi</Label>
          <div className="relative">
            <Input
              id="password"
              name="password"
              type={shown ? "text" : "password"}
              autoComplete="current-password"
              required
              className={`${field} pr-12`}
            />
            <button
              type="button"
              onClick={() => setShown(!shown)}
              aria-label={shown ? "Sembunyikan kata sandi" : "Tampilkan kata sandi"}
              className="absolute inset-y-0 right-0 flex w-12 cursor-pointer items-center justify-end border-0 bg-transparent text-foam hover:text-white"
            >
              <Icon name={shown ? "eyeOff" : "eye"} size={20} />
            </button>
          </div>
        </div>

        <Button
          type="submit"
          loading={pending}
          className="mt-2 h-14 w-full rounded-full bg-voice text-lg font-semibold text-night hover:bg-white"
        >
          Masuk
        </Button>

        <p className="m-0 text-base text-foam">
          Belum punya akun?{" "}
          <Link
            href={`/daftar?next=${encodeURIComponent(next)}`}
            className="font-semibold text-white underline underline-offset-4 hover:text-voice"
          >
            Daftar di sini
          </Link>
        </p>
      </form>
    </>
  );
}

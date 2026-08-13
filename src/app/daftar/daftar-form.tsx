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

import { daftarAction, type DaftarState } from "./actions";

const INITIAL: DaftarState = { error: null };

export function DaftarForm() {
  const params = useSearchParams();
  const next = params.get("next") ?? "";
  const [state, action, pending] = useActionState(daftarAction, INITIAL);

  return (
    <div className="t-login__card">
      <h1>Daftar Akun Suaraku</h1>
      <p className="sub">
        Untuk pegawai magang/PPPK yang belum punya akun. Isi data berikut
        untuk langsung masuk.
      </p>

      {state.error && (
        <Alert variant="danger" showIcon className="mb-4">
          <AlertDescription>{state.error}</AlertDescription>
        </Alert>
      )}

      <form action={action} className="flex flex-col gap-4">
        <input type="hidden" name="next" value={next} />

        <div className="flex flex-col gap-1.5">
          <Label htmlFor="nama">Nama lengkap</Label>
          <Input
            id="nama"
            name="nama"
            autoComplete="name"
            placeholder="mis. Budi Santoso"
            required
          />
        </div>

        <div className="flex flex-col gap-1.5">
          <Label htmlFor="email">Email</Label>
          <Input
            id="email"
            name="email"
            type="email"
            autoComplete="email"
            autoCapitalize="none"
            spellCheck={false}
            placeholder="mis. budi@gmail.com"
            required
          />
        </div>

        <div className="flex flex-col gap-1.5">
          <Label htmlFor="nomorWa">Nomor WhatsApp</Label>
          <Input
            id="nomorWa"
            name="nomorWa"
            autoComplete="tel"
            placeholder="mis. 081234567890"
            required
          />
        </div>

        <div className="flex flex-col gap-1.5">
          <Label htmlFor="nip">NIP (opsional)</Label>
          <Input id="nip" name="nip" placeholder="Jika ada" />
        </div>

        <div className="flex flex-col gap-1.5">
          <Label htmlFor="nipBps">NIP BPS (opsional)</Label>
          <Input id="nipBps" name="nipBps" placeholder="Jika ada" />
        </div>

        <Button type="submit" loading={pending} className="mt-1 w-full">
          Daftar &amp; Masuk
        </Button>
      </form>
    </div>
  );
}

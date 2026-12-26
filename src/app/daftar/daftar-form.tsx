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
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/presentation/components/ui/select";

import { daftarAction, type DaftarState } from "./actions";
import { ALERT_IN } from "@/presentation/lib/motion-classes";

const INITIAL: DaftarState = { error: null };

export function DaftarForm() {
  const params = useSearchParams();
  const next = params.get("next") ?? "";
  const [state, action, pending] = useActionState(daftarAction, INITIAL);

  return (
    <div className="t-login__card">
      <h1>Daftar Akun</h1>
      <p className="sub">
        Isi data berikut untuk langsung masuk.
      </p>

      {state.error && (
        <Alert variant="danger" showIcon className={`mb-4 ${ALERT_IN}`}>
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
          <Label htmlFor="jenisKelamin">Jenis Kelamin</Label>
          <Select name="jenisKelamin" required>
            <SelectTrigger id="jenisKelamin">
              <SelectValue placeholder="Pilih jenis kelamin" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="LAKI_LAKI">Laki-laki</SelectItem>
              <SelectItem value="PEREMPUAN">Perempuan</SelectItem>
            </SelectContent>
          </Select>
        </div>

        <Button type="submit" loading={pending} className="mt-1 w-full">
          Daftar &amp; Masuk
        </Button>

        <p className="sub text-center">
          Sudah punya akun?{" "}
          <LinkButton asChild variant="link" size="sm" className="h-auto px-0">
            <Link href={`/login?next=${encodeURIComponent(next)}`}>
              Masuk di sini
            </Link>
          </LinkButton>
        </p>
      </form>
    </div>
  );
}

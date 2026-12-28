"use client";

/**
 * Form lapor kendala di aplikasi ponsel: foto dulu, lalu kategori, judul,
 * deskripsi, lokasi dan prioritas. Tiket dibuat lewat endpoint yang sama
 * dengan wizard web, lalu foto diunggah satu per satu sebagai lampiran.
 */

import { useEffect, useRef, useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";

import { PRIORITY_CONFIG } from "@/application/tickets/status";
import type { Priority } from "@/core/entities/enums";
import { Icon, type IconName } from "@/presentation/components/icon";
import { Button } from "@/presentation/components/ui/button";
import { Input } from "@/presentation/components/ui/input";
import { Label } from "@/presentation/components/ui/label";
import { Textarea } from "@/presentation/components/ui/textarea";
import { useKategoriList } from "@/presentation/hooks/use-kategori";
import { uploadTicketAttachmentFile, useCreateTicket } from "@/presentation/hooks/use-tickets";
import {
  DESKRIPSI_MIN,
  JUDUL_MIN,
  laporBelumLengkap,
  MAX_FOTO_LAPORAN,
  tujuanSetelahKirim,
} from "@/presentation/lib/mobile";
import { cn } from "@/presentation/lib/utils";
import { FotoPicker } from "./foto-picker";

const PRIORITIES: Priority[] = ["RENDAH", "SEDANG", "TINGGI", "KRITIS"];

type FotoTerpilih = { id: string; file: File; url: string };

function pesanGalat(error: unknown): string {
  return error instanceof Error ? error.message : "Terjadi kesalahan. Coba lagi.";
}

const pilihanClass =
  "flex cursor-pointer items-center gap-3 rounded-xl border border-border-subtle bg-surface-raised p-3 text-left transition-colors duration-fast ease-out has-[:checked]:border-brand-primary has-[:checked]:bg-brand-primary/5 has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-ring";

export function MobileLaporForm() {
  const router = useRouter();
  const { data: kategori = [], isLoading: kategoriLoading, isError: kategoriError, refetch } = useKategoriList({
    aktif: true,
  });
  const createTicket = useCreateTicket();

  const [foto, setFoto] = useState<FotoTerpilih[]>([]);
  const [kategoriSlug, setKategoriSlug] = useState("");
  const [judul, setJudul] = useState("");
  const [deskripsi, setDeskripsi] = useState("");
  const [lokasi, setLokasi] = useState("");
  const [prioritas, setPrioritas] = useState<Priority>("SEDANG");
  const [mengunggah, setMengunggah] = useState(false);
  const [galat, setGalat] = useState<string | null>(null);

  // Object URL pratinjau dilepas saat foto dihapus atau halaman ditinggalkan.
  const fotoRef = useRef<FotoTerpilih[]>([]);
  useEffect(() => {
    fotoRef.current = foto;
  }, [foto]);
  useEffect(() => () => fotoRef.current.forEach((f) => URL.revokeObjectURL(f.url)), []);

  function tambahFoto(file: File) {
    const baru = { id: `${Date.now()}-${Math.random().toString(36).slice(2)}`, file, url: URL.createObjectURL(file) };
    setFoto((prev) => [...prev, baru]);
  }

  function hapusFoto(id: string) {
    const dihapus = foto.find((f) => f.id === id);
    if (dihapus) URL.revokeObjectURL(dihapus.url);
    setFoto((prev) => prev.filter((f) => f.id !== id));
    setGalat(null);
  }

  const sibuk = createTicket.isPending || mengunggah;

  async function kirim(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const belum = laporBelumLengkap({ kategoriSlug, judul, deskripsi });
    if (belum) {
      setGalat(belum);
      return;
    }
    setGalat(null);
    try {
      const created = await createTicket.mutateAsync({
        kategoriSlug,
        judul,
        deskripsi,
        prioritas,
        lokasi: lokasi.trim() || null,
      });
      setMengunggah(true);
      let unggahGagal = false;
      for (const f of foto) {
        try {
          await uploadTicketAttachmentFile(created.kode, f.file);
        } catch {
          unggahGagal = true;
          break;
        }
      }
      router.push(tujuanSetelahKirim(created.kode, unggahGagal));
    } catch (error) {
      setMengunggah(false);
      setGalat(pesanGalat(error));
    }
  }

  return (
    <form onSubmit={kirim} className="flex flex-col gap-6" noValidate>
      <div>
        <h1 className="text-xl font-semibold text-content-primary">Lapor kendala</h1>
        <p className="text-sm text-content-secondary">Potret kendalanya, lalu ceritakan singkat.</p>
      </div>

      <section aria-labelledby="lapor-foto" className="flex flex-col gap-3">
        <h2 id="lapor-foto" className="text-sm font-semibold text-content-primary">
          Foto <span className="font-normal text-content-secondary">(opsional, maks. {MAX_FOTO_LAPORAN})</span>
        </h2>
        {foto.length > 0 ? (
          <ul className="m-0 grid list-none *:mt-0 grid-cols-3 gap-2 p-0">
            {foto.map((f, i) => (
              <li key={f.id} className="relative">
                {/* eslint-disable-next-line @next/next/no-img-element -- pratinjau blob lokal, bukan aset Next */}
                <img
                  src={f.url}
                  alt={`Foto ${i + 1}`}
                  className="aspect-square w-full rounded-lg border border-border-subtle object-cover"
                />
                <button
                  type="button"
                  onClick={() => hapusFoto(f.id)}
                  aria-label={`Hapus foto ${i + 1}`}
                  className="absolute right-1 top-1 inline-flex size-8 items-center justify-center rounded-full bg-surface-inverse/80 text-content-inverse"
                >
                  <Icon name="x" size={14} />
                </button>
              </li>
            ))}
          </ul>
        ) : null}
        <FotoPicker sisa={MAX_FOTO_LAPORAN - foto.length} disabled={sibuk} onPick={tambahFoto} />
      </section>

      <fieldset className="m-0 flex flex-col gap-2 border-0 p-0">
        <legend className="mb-2 text-sm font-semibold text-content-primary">Kategori</legend>
        {kategoriLoading ? (
          <p role="status" className="text-sm text-content-secondary">
            Memuat kategori…
          </p>
        ) : kategoriError ? (
          <div role="alert" className="flex items-center justify-between gap-2 text-sm text-content-secondary">
            <span>Kategori gagal dimuat.</span>
            <Button type="button" size="sm" variant="outline" onClick={() => refetch()}>
              Coba lagi
            </Button>
          </div>
        ) : (
          kategori.map((k) => (
            <label key={k.slug} className={pilihanClass}>
              <input
                type="radio"
                name="kategori"
                value={k.slug}
                checked={kategoriSlug === k.slug}
                onChange={() => setKategoriSlug(k.slug)}
                className="sr-only"
              />
              <span className="flex size-9 shrink-0 items-center justify-center rounded-full bg-brand-primary/10 text-content-brand">
                <Icon name={(k.icon as IconName) || "tag"} size={18} />
              </span>
              <span className="flex flex-col">
                <span className="font-medium text-content-primary">{k.label}</span>
                {k.deskripsi ? <span className="text-xs text-content-secondary">{k.deskripsi}</span> : null}
              </span>
            </label>
          ))
        )}
      </fieldset>

      <div className="flex flex-col gap-1.5">
        <Label htmlFor="lapor-judul">Judul singkat</Label>
        <Input
          id="lapor-judul"
          value={judul}
          onChange={(e) => setJudul(e.target.value)}
          placeholder="mis. AC ruang rapat lantai 2 bocor"
          maxLength={160}
          aria-describedby="lapor-judul-hint"
        />
        <p id="lapor-judul-hint" className="text-xs text-content-secondary">
          Minimal {JUDUL_MIN} karakter.
        </p>
      </div>

      <div className="flex flex-col gap-1.5">
        <Label htmlFor="lapor-deskripsi">Deskripsi</Label>
        <Textarea
          id="lapor-deskripsi"
          value={deskripsi}
          onChange={(e) => setDeskripsi(e.target.value)}
          placeholder="Apa yang terjadi, sejak kapan, dan apa dampaknya…"
          maxLength={4000}
          rows={4}
          aria-describedby="lapor-deskripsi-hint"
        />
        <p id="lapor-deskripsi-hint" className="text-xs text-content-secondary">
          Minimal {DESKRIPSI_MIN} karakter.
        </p>
      </div>

      <div className="flex flex-col gap-1.5">
        <Label htmlFor="lapor-lokasi">
          Lokasi <span className="font-normal text-content-secondary">(opsional)</span>
        </Label>
        <Input
          id="lapor-lokasi"
          value={lokasi}
          onChange={(e) => setLokasi(e.target.value)}
          placeholder="mis. Lantai 2, ruang rapat"
          maxLength={160}
        />
      </div>

      <fieldset className="m-0 border-0 p-0">
        <legend className="mb-2 text-sm font-semibold text-content-primary">Prioritas</legend>
        <div className="grid grid-cols-4 gap-2">
          {PRIORITIES.map((p) => (
            <label
              key={p}
              className={cn(pilihanClass, "justify-center p-2 text-center text-sm font-medium text-content-primary")}
            >
              <input
                type="radio"
                name="prioritas"
                value={p}
                checked={prioritas === p}
                onChange={() => setPrioritas(p)}
                className="sr-only"
              />
              {PRIORITY_CONFIG[p].label}
            </label>
          ))}
        </div>
      </fieldset>

      {galat ? (
        <p role="alert" className="text-sm text-feedback-danger">
          {galat}
        </p>
      ) : null}

      <Button type="submit" size="lg" loading={sibuk}>
        <Icon name="send" size={16} />
        {mengunggah ? "Mengunggah foto…" : "Kirim laporan"}
      </Button>
    </form>
  );
}

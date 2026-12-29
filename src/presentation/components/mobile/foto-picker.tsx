"use client";

/**
 * Tombol "Ambil foto" dan "Pilih dari galeri" di aplikasi ponsel. Foto
 * diperkecil dan metadatanya (termasuk lokasi GPS) dibuang sebelum diserahkan
 * ke pemanggil, lalu dicek jenis dan ukurannya dengan aturan lampiran tiket.
 */

import { useRef, useState } from "react";

import { validateAttachmentInput } from "@/core/services/tickets/attachment-policy";
import { Icon } from "@/presentation/components/icon";
import { Button } from "@/presentation/components/ui/button";
import { namaFotoKamera, siapkanFoto } from "@/presentation/lib/siapkan-foto";

const GALERI_ACCEPT = "image/jpeg,image/png,image/webp";

export function FotoPicker({
  sisa,
  disabled,
  onPick,
}: {
  /** Jumlah foto yang masih boleh ditambahkan. */
  sisa: number;
  disabled?: boolean;
  onPick: (file: File) => void;
}) {
  const kameraRef = useRef<HTMLInputElement>(null);
  const galeriRef = useRef<HTMLInputElement>(null);
  const [memproses, setMemproses] = useState(false);
  const [galat, setGalat] = useState<string | null>(null);

  async function pilih(event: React.ChangeEvent<HTMLInputElement>, dariKamera: boolean) {
    const berkas = Array.from(event.target.files ?? []);
    event.target.value = ""; // Foto yang sama bisa dipilih lagi.
    if (berkas.length === 0) return;
    setGalat(null);
    setMemproses(true);
    try {
      for (const asli of berkas.slice(0, sisa)) {
        const bernama = dariKamera
          ? new File([asli], namaFotoKamera(new Date()), { type: asli.type })
          : asli;
        const foto = await siapkanFoto(bernama);
        const ditolak = validateAttachmentInput({ namaFile: foto.name, mime: foto.type, size: foto.size });
        if (ditolak) throw new Error(ditolak);
        onPick(foto);
      }
      if (berkas.length > sisa) {
        setGalat(`Hanya ${sisa} foto lagi yang bisa ditambahkan; sisanya tidak dilampirkan.`);
      }
    } catch (error) {
      setGalat(error instanceof Error ? error.message : "Foto gagal diproses.");
    } finally {
      setMemproses(false);
    }
  }

  const nonaktif = disabled || memproses || sisa <= 0;

  return (
    <div className="flex flex-col gap-2">
      <div className="grid grid-cols-2 gap-2">
        <Button
          type="button"
          variant="outline"
          size="lg"
          disabled={nonaktif}
          loading={memproses}
          onClick={() => kameraRef.current?.click()}
        >
          {memproses ? null : <Icon name="camera" size={18} />}
          Ambil foto
        </Button>
        <Button type="button" variant="outline" size="lg" disabled={nonaktif} onClick={() => galeriRef.current?.click()}>
          <Icon name="image" size={18} />
          Pilih dari galeri
        </Button>
      </div>
      {/* Tipe MIME, bukan ekstensi: Android hanya membuka kamera langsung untuk `image/*` atau turunannya. */}
      <input
        ref={kameraRef}
        type="file"
        accept="image/jpeg"
        capture="environment"
        hidden
        aria-label="Foto dari kamera"
        onChange={(event) => void pilih(event, true)}
      />
      <input
        ref={galeriRef}
        type="file"
        accept={GALERI_ACCEPT}
        multiple
        hidden
        aria-label="Foto dari galeri"
        onChange={(event) => void pilih(event, false)}
      />
      <p className="text-xs text-content-secondary">
        Foto diperkecil dan lokasi GPS di dalamnya dibuang sebelum dikirim.
      </p>
      {galat ? (
        <p role="alert" className="text-sm text-feedback-danger">
          {galat}
        </p>
      ) : null}
    </div>
  );
}

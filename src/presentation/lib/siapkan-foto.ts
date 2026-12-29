/**
 * Menyiapkan foto di peramban sebelum diunggah (pola Kinara `siapkan-berkas-bukti`).
 * JPEG, WebP dan PNG digambar ulang lewat canvas: sisi terpanjang dibatasi, dan
 * semua metadata, termasuk lokasi GPS dan model kamera, ikut terbuang. Orientasi
 * EXIF sudah diterapkan peramban saat `<img>` didekode, jadi foto tetap tegak.
 */

export const FOTO_SISI_MAKS = 1920;
const FOTO_KUALITAS = 0.85;

/** Ukuran foto setelah sisi terpanjangnya dibatasi; foto kecil tidak diperbesar. */
export function ukuranFoto(width: number, height: number): { width: number; height: number } {
  const skala = Math.min(1, FOTO_SISI_MAKS / Math.max(width, height));
  return {
    width: Math.max(1, Math.round(width * skala)),
    height: Math.max(1, Math.round(height * skala)),
  };
}

/**
 * Tipe keluaran setelah digambar ulang, atau `null` bila berkas dikirim apa adanya.
 * GIF dibiarkan karena canvas membuang animasinya; GIF juga tidak membawa EXIF.
 */
export function tipeFotoKeluaran(mime: string): "image/jpeg" | "image/png" | null {
  if (mime === "image/jpeg" || mime === "image/webp") return "image/jpeg";
  if (mime === "image/png") return "image/png";
  return null;
}

/** Nama berkas keluaran: ekstensi mengikuti tipe baru supaya tidak menyesatkan. */
export function namaFotoKeluaran(nama: string, tipe: "image/jpeg" | "image/png"): string {
  const dasar = nama.replace(/\.[^.]+$/, "") || "foto";
  return `${dasar}.${tipe === "image/png" ? "png" : "jpg"}`;
}

function duaDigit(n: number): string {
  return String(n).padStart(2, "0");
}

/** Nama foto dari kamera, yang di ponsel sering hanya "image.jpg". */
export function namaFotoKamera(waktu: Date): string {
  const tanggal = `${waktu.getFullYear()}${duaDigit(waktu.getMonth() + 1)}${duaDigit(waktu.getDate())}`;
  const jam = `${duaDigit(waktu.getHours())}${duaDigit(waktu.getMinutes())}${duaDigit(waktu.getSeconds())}`;
  return `foto-${tanggal}-${jam}.jpg`;
}

export const FOTO_GAGAL_DIPROSES =
  "Foto gagal diproses, jadi tidak dilampirkan. Coba lagi atau pilih foto lain.";

/**
 * Hanya berjalan di peramban. Melempar galat bila foto gagal diproses: berkas
 * asli bisa berisi lokasi, jadi tidak boleh dikirim diam-diam sebagai cadangan.
 */
export async function siapkanFoto(file: File): Promise<File> {
  const tipe = tipeFotoKeluaran(file.type);
  if (!tipe) return file;

  const objectUrl = URL.createObjectURL(file);
  try {
    // <img> (bukan createImageBitmap) karena orientasi EXIF diterapkan di semua peramban yang didukung.
    const image = new Image();
    image.src = objectUrl;
    await image.decode();

    const canvas = document.createElement("canvas");
    Object.assign(canvas, ukuranFoto(image.naturalWidth, image.naturalHeight));
    const context = canvas.getContext("2d");
    if (!context) throw new Error("Canvas tidak tersedia");
    context.drawImage(image, 0, 0, canvas.width, canvas.height);

    const blob = await new Promise<Blob | null>((resolve) =>
      canvas.toBlob(resolve, tipe, tipe === "image/jpeg" ? FOTO_KUALITAS : undefined),
    );
    if (!blob) throw new Error("Canvas gagal menghasilkan foto");
    return new File([blob], namaFotoKeluaran(file.name, tipe), { type: tipe, lastModified: Date.now() });
  } catch {
    throw new Error(FOTO_GAGAL_DIPROSES);
  } finally {
    URL.revokeObjectURL(objectUrl);
  }
}

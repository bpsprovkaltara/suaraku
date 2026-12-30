import type { VotingShareSummary } from "@/core/repositories/IVotingRepository";

// Token share-link voting dibuat dari alfabet ini (lihat
// src/infrastructure/database/share-token.ts). Pola dibuat sedikit lebih longgar
// pada panjang supaya token lama tetap dikenali, tetapi tetap menolak karakter
// lain agar `next` tidak bisa dipakai menyelundupkan path.
const POLA_NEXT_SHARE = /^\/v\/s\/([a-z0-9]{6,32})$/;

/**
 * Ambil token share-link dari nilai `next` (mis. "/v/s/abc234defg").
 * Pendaftaran mandiri hanya dibuka lewat tautan voting, dan tautan itu selalu
 * membawa pengguna ke /daftar?next=/v/s/<token>.
 */
export function shareTokenDariNext(next: string | null | undefined): string | null {
  if (!next) return null;
  const m = POLA_NEXT_SHARE.exec(next.trim());
  return m ? m[1] : null;
}

/**
 * Voting membuka pendaftaran selama belum berakhir dan belum ditutup paksa.
 * Pendaftaran sebelum voting dimulai tetap diizinkan, karena tautan biasanya
 * dibagikan lebih awal.
 */
export function votingMembukaPendaftaran(
  voting: Pick<VotingShareSummary, "berakhirPada" | "ditutupPaksaPada">,
  now: Date,
): boolean {
  if (voting.ditutupPaksaPada) return false;
  return voting.berakhirPada.getTime() > now.getTime();
}

export const PESAN_PENDAFTARAN_TERTUTUP =
  "Pendaftaran akun hanya bisa lewat tautan voting yang masih berjalan. Minta tautannya ke admin Suaraku.";

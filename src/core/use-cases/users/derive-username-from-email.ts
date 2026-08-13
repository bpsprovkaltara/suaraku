// Turunkan username registrasi mandiri dari local-part alamat email peserta.
// Berbeda dari `deriveUsername` (menara-merge.ts) yang dikunci ke domain
// @bps.go.id: fungsi ini menerima email dari domain manapun (pegawai
// magang/PPPK biasanya belum punya alamat @bps.go.id). Format username tetap
// meniru pola yang sama (regex disalin, bukan diimpor — bounded context beda)
// demi konsistensi username lintas kedua sumber akun.
const POLA_USERNAME = /^[a-z0-9][a-z0-9._-]{2,}$/;

export function deriveUsernameFromEmail(email: string): string | null {
  const normal = email.trim().toLowerCase();
  const at = normal.indexOf("@");
  if (at <= 0) return null;
  const local = normal.slice(0, at);
  return POLA_USERNAME.test(local) ? local : null;
}

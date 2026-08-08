// Flag rollout kepemilikan profil pegawai oleh Menara.
// Hanya literal "true" yang mengaktifkan; unset atau nilai lain fail ke mode lokal.
export function isMenaraReadOnly(value = process.env.MENARA_READ_ONLY): boolean {
  return value === "true";
}

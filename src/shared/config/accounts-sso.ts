// Saklar masuk SSO Accounts. Hanya literal "true" yang mengaktifkan; unset atau
// nilai lain mengembalikan aplikasi ke masuk kata sandi lokal saja.
export function isAccountsSsoEnabled(value = process.env.ACCOUNTS_SSO_ENABLED): boolean {
  return value === "true";
}

/** Penanda bahwa pemeriksaan senyap baru saja dicoba; mencegah pengalihan berulang. */
export const SSO_PROBE_COOKIE = "sso_probe";

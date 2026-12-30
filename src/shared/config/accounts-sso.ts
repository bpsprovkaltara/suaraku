// Saklar masuk SSO Accounts. Hanya literal "true" yang mengaktifkan; unset atau
// nilai lain mengembalikan aplikasi ke masuk kata sandi lokal saja.
export function isAccountsSsoEnabled(value = process.env.ACCOUNTS_SSO_ENABLED): boolean {
  return value === "true";
}

/** Penanda bahwa pemeriksaan senyap baru saja dicoba; mencegah pengalihan berulang. */
export const SSO_PROBE_COOKIE = "sso_probe";

export const SSO_CHANNEL_NAME = "bps-sso-auth";
export const SSO_STORAGE_KEY = "bps-sso-result";

export type SsoErrorCode = "no_access" | "sso_denied" | "sso_unavailable";

export const SSO_NO_ACCESS_MESSAGE =
  "Data pegawai Anda belum terdaftar atau sedang tidak aktif di aplikasi ini. Hubungi tim Kepegawaian.";

export const SSO_ERROR_MESSAGES: Record<SsoErrorCode, string> = {
  no_access: SSO_NO_ACCESS_MESSAGE,
  sso_denied: "Proses masuk melalui SSO dibatalkan atau kedaluwarsa. Silakan coba lagi.",
  sso_unavailable:
    "Layanan SSO sedang tidak dapat dihubungi. Coba lagi sebentar lagi, atau gunakan akses admin darurat.",
};

export function parseSsoError(value: unknown): SsoErrorCode | null {
  return typeof value === "string" && Object.hasOwn(SSO_ERROR_MESSAGES, value) ? (value as SsoErrorCode) : null;
}

const REQUEST_ID_RE = /^[A-Za-z0-9_-]{8,128}$/;

/** Validasi `rid` yang dibawa tab baru untuk mencocokkan jabat tangan antar-tab. */
export function sanitizeRequestId(value: unknown): string | null {
  return typeof value === "string" && REQUEST_ID_RE.test(value) ? value : null;
}

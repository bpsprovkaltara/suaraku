// Konfigurasi new-reminder dari environment.
//
// Nama baru (`NEW_REMINDER_*`) memakai profil aplikasi `suaraku` di
// new-reminder: kunci `nrk_...` dan webhook secret `whsec_...` khusus Suaraku.
// Nama lama (`REMINDER_*`) tetap dibaca selama masa peralihan, agar pengiriman
// tidak berhenti sebelum kunci baru terpasang. Hapus fallback ini setelah
// kunci lama dicabut di new-reminder.

type Env = Record<string, string | undefined>;

export type NewReminderSendConfig = { baseUrl: string; apiKey: string };

function pick(env: Env, name: string, legacy: string): string {
  return env[name]?.trim() || env[legacy]?.trim() || "";
}

/** `null` berarti pengiriman WA belum dikonfigurasi. */
export function readNewReminderSendConfig(env: Env = process.env): NewReminderSendConfig | null {
  const baseUrl = pick(env, "NEW_REMINDER_BASE_URL", "REMINDER_API_URL").replace(/\/+$/, "");
  const apiKey = pick(env, "NEW_REMINDER_API_KEY", "REMINDER_API_KEY");
  if (!baseUrl || !apiKey || !URL.canParse(baseUrl)) return null;
  return { baseUrl, apiKey };
}

/**
 * Secret yang diterima untuk memverifikasi callback: secret profil aplikasi
 * dan, selama peralihan, secret global lama. Pesan yang diantrekan dengan
 * kunci lama masih ditandatangani secret lama.
 */
export function readNewReminderWebhookSecrets(env: Env = process.env): string[] {
  const secrets = [env.NEW_REMINDER_WEBHOOK_SECRET?.trim(), env.REMINDER_WEBHOOK_SECRET?.trim()];
  return [...new Set(secrets.filter((s): s is string => !!s))];
}

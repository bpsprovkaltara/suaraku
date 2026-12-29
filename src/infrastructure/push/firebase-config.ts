// Kredensial akun layanan Firebase untuk mengirim push (FCM HTTP v1).
// Disimpan sebagai env/secret, tidak pernah di repo.
export type FirebaseServerConfig = {
  projectId: string;
  clientEmail: string;
  privateKey: string;
};

// null = push belum diatur; kiriman push dilewati, kanal lain tetap jalan.
export function readFirebaseServerConfig(env: Record<string, string | undefined> = process.env): FirebaseServerConfig | null {
  const projectId = env.FIREBASE_PROJECT_ID?.trim();
  const clientEmail = env.FIREBASE_CLIENT_EMAIL?.trim();
  // Banyak panel hosting menyimpan baris baru sebagai "\n" literal.
  const privateKey = env.FIREBASE_PRIVATE_KEY?.replace(/\\n/g, "\n").trim();
  if (!projectId || !clientEmail || !privateKey) return null;
  if (!/^[a-z0-9-]{4,64}$/.test(projectId)) return null;
  if (!privateKey.includes("PRIVATE KEY")) return null;
  return { projectId, clientEmail, privateKey };
}

// Konfigurasi publik Firebase untuk peramban (/m). Nilainya memang tampil di
// klien; dibaca saat runtime agar tidak perlu dibangun ulang per lingkungan.
export type FirebaseWebConfig = {
  apiKey: string;
  projectId: string;
  appId: string;
  messagingSenderId: string;
  vapidKey: string;
};

export function readFirebaseWebConfig(env: Record<string, string | undefined> = process.env): FirebaseWebConfig | null {
  const nilai = {
    apiKey: env.FIREBASE_WEB_API_KEY?.trim(),
    projectId: env.FIREBASE_PROJECT_ID?.trim(),
    appId: env.FIREBASE_WEB_APP_ID?.trim(),
    messagingSenderId: env.FIREBASE_MESSAGING_SENDER_ID?.trim(),
    vapidKey: env.FIREBASE_VAPID_KEY?.trim(),
  };
  if (Object.values(nilai).some((v) => !v)) return null;
  return nilai as FirebaseWebConfig;
}

// Push hanya ditawarkan di /m bila sisi server juga bisa mengirim.
export function konfigurasiPushKlien(env: Record<string, string | undefined> = process.env): FirebaseWebConfig | null {
  return readFirebaseServerConfig(env) ? readFirebaseWebConfig(env) : null;
}

// INotifier — port keluar untuk mengirim notifikasi teks (WhatsApp) lewat
// new-reminder. Implementasi konkret hidup di infrastructure.

// Penerima dialamatkan dengan ID pegawai Menara. Nomor telepon hanya untuk
// akun lokal yang tidak tertaut ke Menara.
export type NotificationRecipient = { menaraPegawaiId: string } | { phone: string };

// `urgent` langsung dikirim; `normal` diantrekan new-reminder per gelombang
// 5 menit agar nomor bot tidak diblokir saat banyak penerima sekaligus.
export type NotificationPriority = "urgent" | "normal";

export type SendNotificationInput = {
  recipient: NotificationRecipient;
  message: string;
  // Ditampilkan new-reminder sebagai header `*[SUARAKU · <topic>]*`.
  topic: string;
  priority: NotificationPriority;
  idempotencyKey: string;
  // true = new-reminder tidak menyimpan isi pesan (mis. password sementara).
  sensitive?: boolean;
  callbackUrl?: string;
};

export type SendNotificationResult = {
  id: string; // id notifikasi pada layanan pengirim
  status: string; // status awal, mis. "QUEUED"
};

export interface INotifier {
  // Melempar Error berisi kode galat saja bila enqueue gagal.
  send(input: SendNotificationInput): Promise<SendNotificationResult>;
}

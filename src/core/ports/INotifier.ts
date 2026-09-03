// INotifier — port keluar untuk mengirim notifikasi teks (mis. WhatsApp) lewat
// layanan eksternal. Implementasi konkret hidup di infrastructure.

export type SendNotificationInput = {
  phone: string;
  message: string;
  idempotencyKey: string;
  callbackUrl?: string;
};

export type SendNotificationResult = {
  id: string; // id notifikasi pada layanan pengirim
  status: string; // status awal, mis. "QUEUED"
};

export interface INotifier {
  send(input: SendNotificationInput): Promise<SendNotificationResult>;
}

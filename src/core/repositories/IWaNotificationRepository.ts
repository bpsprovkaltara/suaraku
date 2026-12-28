import type { WaStatus } from "@/core/entities/enums";
import type { WaNotification } from "@/core/entities/WaNotification";

// Tepat satu alamat terisi: ID Menara (akun tertaut) atau nomor (akun lokal).
export type CreateWaNotificationDTO = {
  phone: string | null;
  menaraPegawaiId: string | null;
  topic: string;
  message: string;
  idempotencyKey: string;
  ticketId?: string | null;
  recipientUserId?: string | null;
};

export type WaDeliveryUpdate = {
  status: WaStatus;
  sentAt?: Date | null;
  error?: string | null;
};

export type WaNotificationFilter = {
  status?: WaStatus;
  search?: string; // cocok pada nomor, nama penerima atau kode tiket
  take?: number; // batas baris (default 100)
};

// Proyeksi baca untuk dashboard pemantauan — flat + join ringan (tanpa entity).
export type WaNotificationListItem = {
  id: string;
  phone: string | null; // null bila dialamatkan dengan ID Menara
  viaMenara: boolean;
  status: WaStatus;
  ticketKode: string | null;
  recipientNama: string | null;
  lastError: string | null;
  sentAt: Date | null;
  createdAt: Date;
};

export type WaStatusCounts = {
  total: number;
  QUEUED: number;
  SENT: number;
  FAILED: number;
  EXPIRED: number;
};

export interface IWaNotificationRepository {
  create(data: CreateWaNotificationDTO): Promise<WaNotification>;
  findById(id: string): Promise<WaNotification | null>;
  findByIdempotencyKey(key: string): Promise<WaNotification | null>;
  // Set reminderId + status setelah enqueue ke layanan pengirim berhasil.
  setReminderId(id: string, reminderId: string, status: WaStatus): Promise<void>;
  markFailed(id: string, error: string): Promise<void>;
  /** Reset a FAILED/EXPIRED row for re-enqueue (clears reminderId + lastError). */
  resetForRetry(id: string, idempotencyKey: string): Promise<WaNotification>;
  // Idempotent: update status berdasarkan id dari layanan pengirim (callback webhook).
  updateStatusByReminderId(reminderId: string, update: WaDeliveryUpdate): Promise<void>;
  // Dashboard pemantauan (SUPERADMIN).
  list(filter?: WaNotificationFilter): Promise<WaNotificationListItem[]>;
  statusCounts(): Promise<WaStatusCounts>;
}

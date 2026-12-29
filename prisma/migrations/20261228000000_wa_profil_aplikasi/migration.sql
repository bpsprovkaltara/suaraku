-- Pengiriman WhatsApp lewat profil aplikasi new-reminder: penerima tertaut
-- Menara dialamatkan dengan ID Menara, sehingga nomor tidak lagi wajib.
ALTER TABLE "WaNotification" ALTER COLUMN "phone" DROP NOT NULL;
ALTER TABLE "WaNotification" ADD COLUMN "menaraPegawaiId" TEXT;
ALTER TABLE "WaNotification" ADD COLUMN "topic" TEXT;

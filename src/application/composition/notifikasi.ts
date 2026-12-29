import { KabarkanKejadianTiket } from "@/core/use-cases/notifications/KabarkanKejadianTiket";
import { KirimKirimanTertunda } from "@/core/use-cases/notifications/KirimKirimanTertunda";
import { DaftarkanPerangkatPush, HapusPerangkatPush } from "@/core/use-cases/notifications/PerangkatPush";
import {
  AmbilPreferensiNotifikasi,
  UbahPreferensiNotifikasi,
} from "@/core/use-cases/notifications/PreferensiNotifikasi";
import { ProsesKonfirmasiTiket } from "@/core/use-cases/notifications/ProsesKonfirmasiTiket";
import { TerbitkanNotifikasi } from "@/core/use-cases/notifications/TerbitkanNotifikasi";
import { PrismaKirimanNotifikasiRepository } from "@/infrastructure/database/repositories/PrismaKirimanNotifikasiRepository";
import { PrismaNotificationRepository } from "@/infrastructure/database/repositories/PrismaNotificationRepository";
import { PrismaNotifikasiTiketRepository } from "@/infrastructure/database/repositories/PrismaNotifikasiTiketRepository";
import { PrismaPerangkatPushRepository } from "@/infrastructure/database/repositories/PrismaPerangkatPushRepository";
import { PrismaPreferensiNotifikasiRepository } from "@/infrastructure/database/repositories/PrismaPreferensiNotifikasiRepository";
import { PrismaUserRepository } from "@/infrastructure/database/repositories/PrismaUserRepository";
import { PrismaWaNotificationRepository } from "@/infrastructure/database/repositories/PrismaWaNotificationRepository";
import { ReminderNotifier } from "@/infrastructure/notifications/ReminderNotifier";
import { FcmPushSender } from "@/infrastructure/push/FcmPushSender";

// Base URL suaraku untuk tautan di WA dan callback status dari new-reminder.
export const appPublicUrl = () => process.env.APP_PUBLIC_URL ?? process.env.NEXTAUTH_URL ?? "";
const konteksAturan = () => ({ baseUrl: appPublicUrl() });

export const resolveTerbitkanNotifikasi = () =>
  new TerbitkanNotifikasi(new PrismaNotificationRepository(), new PrismaKirimanNotifikasiRepository());

export const resolveKabarkanKejadianTiket = () =>
  new KabarkanKejadianTiket(new PrismaNotifikasiTiketRepository(), resolveTerbitkanNotifikasi(), konteksAturan());

export const resolveProsesKonfirmasiTiket = () =>
  new ProsesKonfirmasiTiket(new PrismaNotifikasiTiketRepository(), resolveTerbitkanNotifikasi(), konteksAturan());

export const resolveKirimKirimanTertunda = () =>
  new KirimKirimanTertunda(
    new PrismaKirimanNotifikasiRepository(),
    new PrismaNotificationRepository(),
    new PrismaPerangkatPushRepository(),
    new PrismaPreferensiNotifikasiRepository(),
    new PrismaUserRepository(),
    new PrismaWaNotificationRepository(),
    new FcmPushSender(),
    new ReminderNotifier(),
    appPublicUrl(),
  );

export const resolveAmbilPreferensiNotifikasi = () =>
  new AmbilPreferensiNotifikasi(new PrismaPreferensiNotifikasiRepository());
export const resolveUbahPreferensiNotifikasi = () =>
  new UbahPreferensiNotifikasi(new PrismaPreferensiNotifikasiRepository());
export const resolveDaftarkanPerangkatPush = () => new DaftarkanPerangkatPush(new PrismaPerangkatPushRepository());
export const resolveHapusPerangkatPush = () => new HapusPerangkatPush(new PrismaPerangkatPushRepository());

export { konfigurasiPushKlien } from "@/infrastructure/push/firebase-config";

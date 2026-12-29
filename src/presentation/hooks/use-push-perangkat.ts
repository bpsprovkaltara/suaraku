"use client";

import { useCallback, useEffect, useRef, useState } from "react";

import { api } from "@/presentation/lib/api-client";

// Status push di perangkat ini, dari sudut pandang pegawai.
export type StatusPush =
  | "memuat"
  | "belum-diatur" // server belum punya kredensial Firebase
  | "tidak-didukung" // peramban tanpa Push API
  | "perlu-layar-utama" // iPhone/iPad: push hanya dari aplikasi Layar Utama
  | "ditolak" // izin notifikasi ditolak di peramban
  | "mati"
  | "aktif"
  | "memproses";

type FirebaseKlien = {
  apiKey: string;
  projectId: string;
  appId: string;
  messagingSenderId: string;
  vapidKey: string;
};

const KUNCI_FID = "suaraku:push-fid";
const SW_URL = "/sw.js";
const SW_SCOPE = "/m";

export function iosTanpaLayarUtama(ua: string, standalone: boolean): boolean {
  return /iPad|iPhone|iPod/.test(ua) && !standalone;
}

function modeStandalone(): boolean {
  const nav = navigator as Navigator & { standalone?: boolean };
  return nav.standalone === true || window.matchMedia?.("(display-mode: standalone)").matches === true;
}

async function siapkanMessaging(config: FirebaseKlien) {
  const [{ getApps, initializeApp }, messaging] = await Promise.all([
    import("firebase/app"),
    import("firebase/messaging"),
  ]);
  if (!(await messaging.isSupported())) return null;
  const app =
    getApps()[0] ??
    initializeApp({
      apiKey: config.apiKey,
      projectId: config.projectId,
      appId: config.appId,
      messagingSenderId: config.messagingSenderId,
    });
  return { messaging, instance: messaging.getMessaging(app) };
}

async function daftarkan(config: FirebaseKlien): Promise<boolean> {
  const siap = await siapkanMessaging(config);
  if (!siap) return false;
  const registration = await navigator.serviceWorker.register(SW_URL, { scope: SW_SCOPE });
  // FID dikirim lewat onRegistered, bukan nilai kembali register().
  siap.messaging.onRegistered(siap.instance, (fid) => {
    localStorage.setItem(KUNCI_FID, fid);
    void api.post("/perangkat-push", { fid, platform: "WEB" }).catch(() => undefined);
  });
  await siap.messaging.register(siap.instance, { vapidKey: config.vapidKey, serviceWorkerRegistration: registration });
  return true;
}

// Push Firebase untuk perangkat ini. Izin diminta hanya lewat ketukan pegawai.
export function usePushPerangkat() {
  const [status, setStatus] = useState<StatusPush>("memuat");
  const [galat, setGalat] = useState<string | null>(null);
  const config = useRef<FirebaseKlien | null>(null);

  useEffect(() => {
    let batal = false;
    (async () => {
      const res = await api
        .get<{ firebase: FirebaseKlien | null }>("/perangkat-push/konfigurasi")
        .catch(() => ({ firebase: null }));
      if (batal) return;
      config.current = res.firebase;
      if (!res.firebase) return setStatus("belum-diatur");
      if (!("serviceWorker" in navigator) || !("Notification" in window) || !("PushManager" in window)) {
        return setStatus(iosTanpaLayarUtama(navigator.userAgent, modeStandalone()) ? "perlu-layar-utama" : "tidak-didukung");
      }
      if (Notification.permission === "denied") return setStatus("ditolak");
      if (Notification.permission === "granted" && localStorage.getItem(KUNCI_FID)) {
        // Segarkan pendaftaran: FID bisa berganti dan perlu dilaporkan ulang.
        const ok = await daftarkan(res.firebase).catch(() => false);
        if (!batal) setStatus(ok ? "aktif" : "mati");
        return;
      }
      setStatus("mati");
    })();
    return () => {
      batal = true;
    };
  }, []);

  const aktifkan = useCallback(async () => {
    const cfg = config.current;
    if (!cfg) return;
    setGalat(null);
    setStatus("memproses");
    try {
      const izin = await Notification.requestPermission();
      if (izin !== "granted") return setStatus(izin === "denied" ? "ditolak" : "mati");
      const ok = await daftarkan(cfg);
      setStatus(ok ? "aktif" : "tidak-didukung");
    } catch {
      setGalat("Gagal mengaktifkan notifikasi. Coba lagi.");
      setStatus("mati");
    }
  }, []);

  const matikan = useCallback(async () => {
    const cfg = config.current;
    setGalat(null);
    setStatus("memproses");
    try {
      const fid = localStorage.getItem(KUNCI_FID);
      if (fid) await api.delete(`/perangkat-push?fid=${encodeURIComponent(fid)}`).catch(() => undefined);
      localStorage.removeItem(KUNCI_FID);
      if (cfg) {
        const siap = await siapkanMessaging(cfg);
        if (siap) await siap.messaging.unregister(siap.instance).catch(() => undefined);
      }
      setStatus("mati");
    } catch {
      setGalat("Gagal mematikan notifikasi. Coba lagi.");
      setStatus("aktif");
    }
  }, []);

  return { status, galat, aktifkan, matikan };
}

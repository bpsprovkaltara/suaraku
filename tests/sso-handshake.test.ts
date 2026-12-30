import { describe, expect, it, mock } from "bun:test";

import {
  buildSsoStartUrl,
  completeSsoTab,
  createLoginSsoSession,
  parseSsoMessage,
  SSO_ACK_TIMEOUT_MS,
  SSO_CLOSE_FALLBACK_MS,
  type BroadcastChannelLike,
  type SsoBrowserEnv,
  type SsoCompleteStatus,
} from "@/presentation/lib/sso-handshake";
import { SSO_CHANNEL_NAME, SSO_STORAGE_KEY } from "@/shared/config/accounts-sso";

/** Bus tiruan multi-tab: tiap tab menerima pesan BroadcastChannel dan/atau storage dari tab lain. */
function buatBusPeramban(opsi: { pakaiBroadcast?: boolean; pakaiStorage?: boolean } = {}) {
  const pakaiBroadcast = opsi.pakaiBroadcast ?? true;
  const pakaiStorage = opsi.pakaiStorage ?? true;

  type PendengarPesan = (event: { data: unknown }) => void;
  type PendengarStorage = (event: { key: string | null; newValue: string | null }) => void;

  const saluran = new Map<string, Set<{ id: number; pendengar: Set<PendengarPesan> }>>();
  const pendengarStorage = new Set<{ tabId: number; fn: PendengarStorage }>();
  const riwayatPesan: unknown[] = [];
  const operasiStorage: Array<{ aksi: "set" | "remove"; key: string; value?: string }> = [];
  let penghitungId = 0;

  type TimerEntry = { id: number; jalan: number; fn: () => void; batal: boolean };
  let waktu = 0;
  let idTimer = 0;
  const timers: TimerEntry[] = [];

  function majukanWaktu(ms: number) {
    waktu += ms;
    for (const t of [...timers]) {
      if (!t.batal && t.jalan <= waktu) {
        t.batal = true;
        t.fn();
      }
    }
  }

  function buatTabEnv(override: Partial<SsoBrowserEnv> = {}) {
    const tabId = ++penghitungId;
    const replaceLocation = mock<(url: string) => void>();
    const assignLocation = mock<(url: string) => void>();
    const close = mock<() => void>();
    const open = mock<(url: string, target: string) => { close: () => void } | null>();

    const env: SsoBrowserEnv = {
      createChannel: pakaiBroadcast
        ? (name: string): BroadcastChannelLike => {
            const set = saluran.get(name) ?? new Set();
            saluran.set(name, set);
            const node = { id: tabId, pendengar: new Set<PendengarPesan>() };
            set.add(node);
            return {
              postMessage(message: unknown) {
                riwayatPesan.push(message);
                for (const tujuan of set) {
                  if (tujuan.id === tabId) continue;
                  for (const fn of [...tujuan.pendengar]) fn({ data: structuredClone(message) });
                }
              },
              addEventListener(_type, listener) {
                node.pendengar.add(listener);
              },
              removeEventListener(_type, listener) {
                node.pendengar.delete(listener);
              },
              close() {
                set.delete(node);
                node.pendengar.clear();
              },
            };
          }
        : () => null,
      storage: pakaiStorage
        ? {
            setItem(key: string, value: string) {
              operasiStorage.push({ aksi: "set", key, value });
              for (const tujuan of [...pendengarStorage]) {
                if (tujuan.tabId === tabId) continue;
                tujuan.fn({ key, newValue: value });
              }
            },
            removeItem(key: string) {
              operasiStorage.push({ aksi: "remove", key });
              for (const tujuan of [...pendengarStorage]) {
                if (tujuan.tabId === tabId) continue;
                tujuan.fn({ key, newValue: null });
              }
            },
          }
        : null,
      addStorageListener: pakaiStorage
        ? (listener) => {
            const entry = { tabId, fn: listener };
            pendengarStorage.add(entry);
            return () => pendengarStorage.delete(entry);
          }
        : () => () => {},
      open,
      close,
      replaceLocation,
      assignLocation,
      setTimeout: (fn, ms) => {
        const entry: TimerEntry = { id: ++idTimer, jalan: waktu + ms, fn, batal: false };
        timers.push(entry);
        return entry.id as unknown as ReturnType<typeof setTimeout>;
      },
      clearTimeout: (id) => {
        const found = timers.find((t) => t.id === (id as unknown as number));
        if (found) found.batal = true;
      },
      ...override,
    };

    return { env, open, close, replaceLocation, assignLocation };
  }

  return { buatTabEnv, majukanWaktu, riwayatPesan, operasiStorage, saluran };
}

describe("buildSsoStartUrl & parseSsoMessage", () => {
  it("menyusun alamat mulai mode tab dan redirect sambil menyaring next berbahaya", () => {
    expect(buildSsoStartUrl("tab", "/tiket/T-1?tab=riwayat", "req-12345678")).toBe(
      "/auth/sso/start?mode=tab&rid=req-12345678&next=%2Ftiket%2FT-1%3Ftab%3Driwayat",
    );
    expect(buildSsoStartUrl("tab", "https://jahat.example/x", "req-12345678")).toBe(
      "/auth/sso/start?mode=tab&rid=req-12345678",
    );
    expect(buildSsoStartUrl("redirect", "/kotak-masuk")).toBe(
      "/auth/sso/start?mode=redirect&next=%2Fkotak-masuk",
    );
    expect(buildSsoStartUrl("redirect", "//jahat.example")).toBe("/auth/sso/start?mode=redirect");
  });

  it("hanya menerima pesan kontrak yang sah dan membuang field tambahan atau galat tak dikenal", () => {
    expect(
      parseSsoMessage({
        type: "sso:done",
        requestId: "req-12345678",
        ok: true,
        next: "https://jahat.example",
        token: "rahasia",
      }),
    ).toEqual({
      type: "sso:done",
      requestId: "req-12345678",
      ok: true,
      next: "/beranda",
    });

    expect(
      parseSsoMessage({
        type: "sso:done",
        requestId: "req-12345678",
        ok: false,
        error: "no_access",
      }),
    ).toEqual({
      type: "sso:done",
      requestId: "req-12345678",
      ok: false,
      error: "no_access",
    });

    expect(parseSsoMessage({ type: "sso:done", requestId: "req-12345678", ok: false, error: "lain" })).toBeNull();
    expect(parseSsoMessage({ type: "sso:ack", requestId: "x" })).toBeNull();
    expect(parseSsoMessage({ type: "sso:ack", requestId: "req-12345678", extra: "x" })).toEqual({
      type: "sso:ack",
      requestId: "req-12345678",
    });
    expect(parseSsoMessage(null)).toBeNull();
  });
});

describe("jabat tangan SSO antar-tab", () => {
  it("membuka tab penuh baru tanpa fitur popup dan menutupnya setelah ack diterima", () => {
    const bus = buatBusPeramban();
    const tabBaruRef = { close: mock() };
    const loginTab = bus.buatTabEnv({ generateRequestId: () => "rid-utama-001" });
    loginTab.open.mockReturnValue(tabBaruRef);

    const onError = mock();
    const onSuccess = mock();
    const sesiLogin = createLoginSsoSession({
      next: "/tiket/T-42",
      env: loginTab.env,
      onError,
      onSuccess,
    });

    expect(sesiLogin.start()).toEqual({ mode: "tab", requestId: "rid-utama-001" });
    expect(loginTab.open).toHaveBeenCalledWith(
      "/auth/sso/start?mode=tab&rid=rid-utama-001&next=%2Ftiket%2FT-42",
      "_blank",
    );
    expect(bus.saluran.has(SSO_CHANNEL_NAME)).toBe(true);

    // Tab baru mengirim sso:done dengan next berbeda/berbahaya; tab awal harus tetap pakai next miliknya sendiri.
    const completeTab = bus.buatTabEnv();
    const statusPerubahan: SsoCompleteStatus[] = [];
    const tutupComplete = completeSsoTab({
      requestId: "rid-utama-001",
      next: "/beranda",
      error: null,
      env: completeTab.env,
      onStatusChange: (s) => statusPerubahan.push(s),
    });

    expect(completeTab.close).toHaveBeenCalledTimes(1);
    expect(tabBaruRef.close).toHaveBeenCalledTimes(1);
    expect(onSuccess).toHaveBeenCalledWith("/tiket/T-42");
    expect(loginTab.replaceLocation).toHaveBeenCalledWith("/tiket/T-42");
    expect(onError).not.toHaveBeenCalled();
    expect(statusPerubahan).toContain("closing");

    // Pesan yang dikirim lewat channel hanya field kontrak tanpa token atau data pribadi.
    expect(bus.riwayatPesan).toEqual([
      { type: "sso:done", requestId: "rid-utama-001", ok: true, next: "/beranda" },
      { type: "sso:ack", requestId: "rid-utama-001" },
    ]);

    tutupComplete();
    sesiLogin.dispose();
  });

  it("jatuh ke pengalihan tab yang sama bila pembukaan tab baru diblokir peramban", () => {
    const bus = buatBusPeramban();
    const loginTab = bus.buatTabEnv({ generateRequestId: () => "rid-blokir-001" });
    loginTab.open.mockReturnValue(null);

    const sesiLogin = createLoginSsoSession({
      next: "/tiket-saya?status=terbuka",
      env: loginTab.env,
    });

    expect(sesiLogin.start()).toEqual({ mode: "redirect" });
    expect(loginTab.assignLocation).toHaveBeenCalledWith(
      "/auth/sso/start?mode=redirect&next=%2Ftiket-saya%3Fstatus%3Dterbuka",
    );
    expect(loginTab.replaceLocation).not.toHaveBeenCalled();

    sesiLogin.dispose();
  });

  it("tanpa ack dalam 1 detik, tab baru tidak menutup diri dan langsung membuka halaman tujuan", () => {
    const bus = buatBusPeramban();
    const completeTab = bus.buatTabEnv();

    const dispose = completeSsoTab({
      requestId: "rid-tanpa-ack-1",
      next: "/tiket/T-9",
      error: null,
      env: completeTab.env,
    });

    // Sebelum 1 detik: belum menutup diri maupun berpindah.
    bus.majukanWaktu(SSO_ACK_TIMEOUT_MS - 1);
    expect(completeTab.close).not.toHaveBeenCalled();
    expect(completeTab.replaceLocation).not.toHaveBeenCalled();

    // Tepat 1 detik: tab baru langsung membuka halaman tujuan di dirinya sendiri.
    bus.majukanWaktu(1);
    expect(completeTab.close).not.toHaveBeenCalled();
    expect(completeTab.replaceLocation).toHaveBeenCalledWith("/tiket/T-9");

    dispose();
  });

  it("tanpa ack dalam 1 detik saat galat, tab baru membuka /login dengan kode galat", () => {
    const bus = buatBusPeramban();
    const completeTab = bus.buatTabEnv();

    const dispose = completeSsoTab({
      requestId: "rid-galat-tanpa-ack",
      next: "/beranda",
      error: "no_access",
      env: completeTab.env,
    });

    bus.majukanWaktu(SSO_ACK_TIMEOUT_MS);
    expect(completeTab.close).not.toHaveBeenCalled();
    expect(completeTab.replaceLocation).toHaveBeenCalledWith("/login?sso_error=no_access");

    dispose();
  });

  it("mengabaikan sso:ack dengan requestId berbeda dan tidak menutup diri sebelum requestId cocok", () => {
    const bus = buatBusPeramban();
    const completeTab = bus.buatTabEnv();
    const pengirimLain = bus.buatTabEnv();
    const chLain = pengirimLain.env.createChannel!(SSO_CHANNEL_NAME)!;

    const dispose = completeSsoTab({
      requestId: "rid-asli-0001",
      next: "/beranda",
      error: null,
      env: completeTab.env,
    });

    // Kirim ack dengan requestId yang salah.
    chLain.postMessage({ type: "sso:ack", requestId: "rid-lain-9999" });
    expect(completeTab.close).not.toHaveBeenCalled();

    // Karena tidak pernah mendapat ack yang cocok, setelah 1 detik tetap lanjut ke tujuan.
    bus.majukanWaktu(SSO_ACK_TIMEOUT_MS);
    expect(completeTab.close).not.toHaveBeenCalled();
    expect(completeTab.replaceLocation).toHaveBeenCalledWith("/beranda");

    chLain.close();
    dispose();
  });

  it("menampilkan status penutupan ditahan bila window.close ditahan peramban selama 300ms", () => {
    const bus = buatBusPeramban();
    const loginTab = bus.buatTabEnv({ generateRequestId: () => "rid-tahan-close" });
    loginTab.open.mockReturnValue({ close: mock() });
    const sesiLogin = createLoginSsoSession({ next: "/beranda", env: loginTab.env });
    sesiLogin.start();

    const completeTab = bus.buatTabEnv();
    const statuses: SsoCompleteStatus[] = [];
    const dispose = completeSsoTab({
      requestId: "rid-tahan-close",
      next: "/beranda",
      error: null,
      env: completeTab.env,
      onStatusChange: (s) => statuses.push(s),
    });

    expect(completeTab.close).toHaveBeenCalledTimes(1);
    expect(statuses).toEqual(["closing"]);

    // 300ms kemudian tab masih hidup (close ditahan peramban): tampilkan kartu ringkas, bukan buka tab kembar.
    bus.majukanWaktu(SSO_CLOSE_FALLBACK_MS);
    expect(statuses).toEqual(["closing", "close-blocked"]);
    expect(completeTab.replaceLocation).not.toHaveBeenCalled();

    // Timer 1 detik sudah dibatalkan sehingga tidak pernah menavigasi tab kembar.
    bus.majukanWaktu(SSO_ACK_TIMEOUT_MS);
    expect(completeTab.replaceLocation).not.toHaveBeenCalled();

    dispose();
    sesiLogin.dispose();
  });

  it("dua tab halaman masuk sama-sama masuk ke tujuan masing-masing saat salah satunya berhasil", () => {
    const bus = buatBusPeramban();
    const tabA = bus.buatTabEnv({ generateRequestId: () => "rid-tab-a-001" });
    tabA.open.mockReturnValue({ close: mock() });
    const tabB = bus.buatTabEnv({ generateRequestId: () => "rid-tab-b-002" });
    tabB.open.mockReturnValue({ close: mock() });

    const sesiA = createLoginSsoSession({ next: "/tiket/T-1", env: tabA.env });
    const sesiB = createLoginSsoSession({ next: "/forum", env: tabB.env });

    // Hanya Tab A yang menekan tombol masuk SSO; Tab B cukup terbuka di /login.
    sesiA.start();

    const completeTab = bus.buatTabEnv();
    const dispose = completeSsoTab({
      requestId: "rid-tab-a-001",
      next: "/tiket/T-1",
      error: null,
      env: completeTab.env,
    });

    // Kedua tab sama-sama berpindah penuh ke tujuan `next` miliknya sendiri.
    expect(tabA.replaceLocation).toHaveBeenCalledWith("/tiket/T-1");
    expect(tabB.replaceLocation).toHaveBeenCalledWith("/forum");
    expect(completeTab.close).toHaveBeenCalledTimes(1);

    dispose();
    sesiA.dispose();
    sesiB.dispose();
  });

  it("galat hanya tampil di tab yang memulainya dan tidak di tab login lain", () => {
    const bus = buatBusPeramban();
    const tabA = bus.buatTabEnv({ generateRequestId: () => "rid-tab-a-err" });
    tabA.open.mockReturnValue({ close: mock() });
    const tabB = bus.buatTabEnv({ generateRequestId: () => "rid-tab-b-err" });
    tabB.open.mockReturnValue({ close: mock() });

    const galatA = mock();
    const galatB = mock();
    const sesiA = createLoginSsoSession({ next: "/tiket/T-1", env: tabA.env, onError: galatA });
    const sesiB = createLoginSsoSession({ next: "/forum", env: tabB.env, onError: galatB });

    sesiA.start();

    const completeTab = bus.buatTabEnv();
    const dispose = completeSsoTab({
      requestId: "rid-tab-a-err",
      next: "/beranda",
      error: "no_access",
      env: completeTab.env,
    });

    expect(galatA).toHaveBeenCalledWith("no_access");
    expect(galatB).not.toHaveBeenCalled();
    expect(tabA.replaceLocation).not.toHaveBeenCalled();
    expect(tabB.replaceLocation).not.toHaveBeenCalled();
    expect(completeTab.close).toHaveBeenCalledTimes(1);

    dispose();
    sesiA.dispose();
    sesiB.dispose();
  });

  it("bila tab pemulai sudah ditutup saat galat, tab login lain tidak membalas ack sehingga tab baru menampilkan galat", () => {
    const bus = buatBusPeramban();
    const tabB = bus.buatTabEnv({ generateRequestId: () => "rid-tab-b-diam" });
    const galatB = mock();
    const sesiB = createLoginSsoSession({ next: "/forum", env: tabB.env, onError: galatB });

    const completeTab = bus.buatTabEnv();
    const dispose = completeSsoTab({
      requestId: "rid-tab-a-hilang",
      next: "/beranda",
      error: "sso_denied",
      env: completeTab.env,
    });

    expect(galatB).not.toHaveBeenCalled();
    expect(completeTab.close).not.toHaveBeenCalled();

    bus.majukanWaktu(SSO_ACK_TIMEOUT_MS);
    expect(completeTab.replaceLocation).toHaveBeenCalledWith("/login?sso_error=sso_denied");

    dispose();
    sesiB.dispose();
  });

  it("tetap bekerja lewat fallback localStorage saat BroadcastChannel tidak tersedia", () => {
    const bus = buatBusPeramban({ pakaiBroadcast: false, pakaiStorage: true });
    const loginTab = bus.buatTabEnv({ generateRequestId: () => "rid-storage-01" });
    loginTab.open.mockReturnValue({ close: mock() });

    const sesiLogin = createLoginSsoSession({ next: "/kotak-masuk", env: loginTab.env });
    sesiLogin.start();

    const completeTab = bus.buatTabEnv();
    const dispose = completeSsoTab({
      requestId: "rid-storage-01",
      next: "/beranda",
      error: null,
      env: completeTab.env,
    });

    expect(loginTab.replaceLocation).toHaveBeenCalledWith("/kotak-masuk");
    expect(completeTab.close).toHaveBeenCalledTimes(1);
    expect(bus.operasiStorage.map((o) => `${o.aksi}:${o.key}`)).toContain(`set:${SSO_STORAGE_KEY}`);
    expect(bus.operasiStorage.map((o) => `${o.aksi}:${o.key}`)).toContain(`remove:${SSO_STORAGE_KEY}`);

    dispose();
    sesiLogin.dispose();
  });
});

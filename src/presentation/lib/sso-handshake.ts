import {
  parseSsoError,
  sanitizeRequestId,
  SSO_CHANNEL_NAME,
  SSO_STORAGE_KEY,
  type SsoErrorCode,
} from "@/shared/config/accounts-sso";
import { sanitizeInternalPath } from "@/shared/validations/internal-path.validation";

const HOME = "/beranda";

export const SSO_ACK_TIMEOUT_MS = 1000;
export const SSO_CLOSE_FALLBACK_MS = 300;

export type SsoDoneMessage =
  | { type: "sso:done"; requestId: string; ok: true; next: string }
  | { type: "sso:done"; requestId: string; ok: false; error: SsoErrorCode };

export type SsoAckMessage = { type: "sso:ack"; requestId: string };
export type SsoBroadcastMessage = SsoDoneMessage | SsoAckMessage;

export type SsoCompleteStatus = "pending" | "closing" | "close-blocked" | "redirecting";

export type BroadcastChannelLike = {
  postMessage(message: unknown): void;
  close(): void;
  addEventListener(type: "message", listener: (event: { data: unknown }) => void): void;
  removeEventListener(type: "message", listener: (event: { data: unknown }) => void): void;
};

export type StorageLike = {
  setItem(key: string, value: string): void;
  removeItem(key: string): void;
};

export type WindowTabLike = {
  close(): void;
};

export type SsoBrowserEnv = {
  createChannel?: (name: string) => BroadcastChannelLike | null;
  storage?: StorageLike | null;
  addStorageListener?: (listener: (event: { key: string | null; newValue: string | null }) => void) => () => void;
  open?: (url: string, target: string) => WindowTabLike | null;
  close?: () => void;
  replaceLocation?: (url: string) => void;
  assignLocation?: (url: string) => void;
  setTimeout?: (fn: () => void, ms: number) => ReturnType<typeof setTimeout>;
  clearTimeout?: (id: ReturnType<typeof setTimeout>) => void;
  generateRequestId?: () => string;
};

export function generateRequestId(): string {
  if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") {
    return crypto.randomUUID();
  }
  const bytes = new Uint8Array(16);
  if (typeof crypto !== "undefined" && typeof crypto.getRandomValues === "function") {
    crypto.getRandomValues(bytes);
  } else {
    for (let i = 0; i < bytes.length; i++) bytes[i] = Math.floor(Math.random() * 256);
  }
  return Array.from(bytes, (b) => b.toString(16).padStart(2, "0")).join("");
}

export function buildSsoStartUrl(mode: "tab" | "redirect", next: string | null, requestId?: string): string {
  const safeNext = sanitizeInternalPath(next);
  const safeRid = mode === "tab" ? sanitizeRequestId(requestId) : null;
  const query = new URLSearchParams({ mode: safeRid ? "tab" : "redirect" });
  if (safeRid) query.set("rid", safeRid);
  if (safeNext) query.set("next", safeNext);
  return `/auth/sso/start?${query}`;
}

/** Validasi ketat pesan antar-tab agar hanya field kontrak yang diproses (tanpa token/PII). */
export function parseSsoMessage(raw: unknown): SsoBroadcastMessage | null {
  if (!raw || typeof raw !== "object") return null;
  const obj = raw as Record<string, unknown>;
  const requestId = sanitizeRequestId(obj.requestId);
  if (!requestId) return null;

  if (obj.type === "sso:ack") {
    return { type: "sso:ack", requestId };
  }

  if (obj.type === "sso:done") {
    if (obj.ok === true) {
      return {
        type: "sso:done",
        requestId,
        ok: true,
        next: sanitizeInternalPath(obj.next) ?? HOME,
      };
    }
    if (obj.ok === false) {
      const error = parseSsoError(obj.error);
      return error ? { type: "sso:done", requestId, ok: false, error } : null;
    }
  }

  return null;
}

function defaultEnv(): Required<SsoBrowserEnv> {
  return {
    createChannel: (name) => {
      if (typeof BroadcastChannel === "undefined") return null;
      try {
        return new BroadcastChannel(name);
      } catch {
        return null;
      }
    },
    storage: typeof window !== "undefined" ? window.localStorage : null,
    addStorageListener: (listener) => {
      if (typeof window === "undefined") return () => {};
      const handler = (event: StorageEvent) => listener({ key: event.key, newValue: event.newValue });
      window.addEventListener("storage", handler);
      return () => window.removeEventListener("storage", handler);
    },
    open: (url, target) => (typeof window !== "undefined" ? window.open(url, target) : null),
    close: () => {
      if (typeof window !== "undefined") window.close();
    },
    replaceLocation: (url) => {
      if (typeof window !== "undefined") window.location.replace(url);
    },
    assignLocation: (url) => {
      if (typeof window !== "undefined") window.location.assign(url);
    },
    setTimeout: (fn, ms) => globalThis.setTimeout(fn, ms),
    clearTimeout: (id) => globalThis.clearTimeout(id),
    generateRequestId,
  };
}

function createTransport(env: Required<SsoBrowserEnv>, onMessage: (msg: SsoBroadcastMessage) => void) {
  const channel = env.createChannel(SSO_CHANNEL_NAME);
  // Saat BroadcastChannel aktif, salinan fallback localStorage untuk pesan yang sama diabaikan agar tidak membalas dua kali.
  const seenOnChannel = new Set<string>();
  const keyOf = (msg: SsoBroadcastMessage) => `${msg.type}:${msg.requestId}:${msg.type === "sso:done" ? msg.ok : ""}`;

  const handleChannel = (event: { data: unknown }) => {
    const parsed = parseSsoMessage(event.data);
    if (!parsed) return;
    seenOnChannel.add(keyOf(parsed));
    onMessage(parsed);
  };
  channel?.addEventListener("message", handleChannel);

  const removeStorage = env.addStorageListener((event) => {
    if (event.key !== SSO_STORAGE_KEY || !event.newValue) return;
    try {
      const parsed = parseSsoMessage(JSON.parse(event.newValue));
      if (!parsed || seenOnChannel.has(keyOf(parsed))) return;
      onMessage(parsed);
    } catch {
      // Abaikan payload storage yang rusak.
    }
  });

  function send(message: SsoBroadcastMessage) {
    try {
      channel?.postMessage(message);
    } catch {
      // Channel bisa tertutup di peramban tertentu; lanjutkan fallback localStorage.
    }
    if (env.storage) {
      try {
        env.storage.setItem(SSO_STORAGE_KEY, JSON.stringify(message));
        env.storage.removeItem(SSO_STORAGE_KEY);
      } catch {
        // Mode privat ketat dapat menolak localStorage.
      }
    }
  }

  function dispose() {
    channel?.removeEventListener("message", handleChannel);
    try {
      channel?.close();
    } catch {
      // Abaikan bila sudah tertutup.
    }
    removeStorage();
  }

  return { send, dispose };
}

export type LoginSsoSessionOptions = {
  next: string | null;
  env?: SsoBrowserEnv;
  onSuccess?: (targetUrl: string) => void;
  onError?: (error: SsoErrorCode) => void;
};

/**
 * Sesi jabat tangan untuk tab `/login` awal.
 * Mendengarkan sejak mount agar dua tab login yang terbuka bersamaan sama-sama masuk saat salah satunya berhasil,
 * sementara galat hanya ditangani oleh tab yang memiliki `requestId` yang sama.
 */
export function createLoginSsoSession(options: LoginSsoSessionOptions) {
  const env: Required<SsoBrowserEnv> = { ...defaultEnv(), ...options.env };
  // Tujuan navigasi selalu milik tab ini sendiri, tidak pernah mempercayai `next` dari pesan channel.
  const rawNext = sanitizeInternalPath(options.next);
  const ownNext = rawNext ?? HOME;
  let activeRequestId: string | null = null;
  let lastHandledErrorRid: string | null = null;
  let openedTab: WindowTabLike | null = null;
  let navigated = false;

  const transport = createTransport(env, (msg) => {
    if (msg.type !== "sso:done") return;

    if (msg.ok) {
      transport.send({ type: "sso:ack", requestId: msg.requestId });
      if (msg.requestId === activeRequestId) {
        try {
          openedTab?.close();
        } catch {
          // Tab mungkin sudah melewati COOP swap.
        }
        openedTab = null;
        activeRequestId = null;
      }
      if (!navigated) {
        navigated = true;
        options.onSuccess?.(ownNext);
        env.replaceLocation(ownNext);
      }
      return;
    }

    // Galat hanya diproses oleh tab pemulai (atau balasan ack ulang untuk requestId yang baru saja ditangani).
    if (msg.requestId !== activeRequestId && msg.requestId !== lastHandledErrorRid) return;
    transport.send({ type: "sso:ack", requestId: msg.requestId });

    if (msg.requestId === activeRequestId) {
      try {
        openedTab?.close();
      } catch {
        // Tab mungkin sudah melewati COOP swap.
      }
      openedTab = null;
      activeRequestId = null;
      lastHandledErrorRid = msg.requestId;
      options.onError?.(msg.error);
    }
  });

  function start(): { mode: "tab"; requestId: string } | { mode: "redirect" } {
    const requestId = env.generateRequestId();
    const tabUrl = buildSsoStartUrl("tab", rawNext, requestId);
    const redirectUrl = buildSsoStartUrl("redirect", rawNext);
    // Tanpa fitur jendela popup agar terbuka sebagai tab penuh baru.
    const tab = env.open(tabUrl, "_blank");
    if (!tab) {
      activeRequestId = null;
      openedTab = null;
      env.assignLocation(redirectUrl);
      return { mode: "redirect" };
    }
    activeRequestId = requestId;
    lastHandledErrorRid = null;
    openedTab = tab;
    return { mode: "tab", requestId };
  }

  function dispose() {
    transport.dispose();
    activeRequestId = null;
    openedTab = null;
  }

  return { start, dispose };
}

export type CompleteSsoTabOptions = {
  requestId: string;
  next: string | null;
  error: SsoErrorCode | null;
  env?: SsoBrowserEnv;
  onStatusChange?: (status: SsoCompleteStatus) => void;
};

/**
 * Jabat tangan di tab baru (`/auth/sso/complete`).
 * Tidak pernah menutup tab sebelum menerima `sso:ack` dengan `requestId` yang sama;
 * bila tidak ada balasan dalam 1 detik, langsung membuka tujuan di tab ini.
 */
export function completeSsoTab(options: CompleteSsoTabOptions): () => void {
  const env: Required<SsoBrowserEnv> = { ...defaultEnv(), ...options.env };
  const safeNext = sanitizeInternalPath(options.next) ?? HOME;
  const fallbackUrl = options.error ? `/login?sso_error=${options.error}` : safeNext;

  let acked = false;
  let disposed = false;
  let ackTimer: ReturnType<typeof setTimeout> | null = null;
  let closeTimer: ReturnType<typeof setTimeout> | null = null;

  function clearTimers() {
    if (ackTimer !== null) {
      env.clearTimeout(ackTimer);
      ackTimer = null;
    }
    if (closeTimer !== null) {
      env.clearTimeout(closeTimer);
      closeTimer = null;
    }
  }

  // Pasang pendengar lebih dulu sebelum mengirim `sso:done`.
  const transport = createTransport(env, (msg) => {
    if (disposed || acked) return;
    if (msg.type !== "sso:ack" || msg.requestId !== options.requestId) return;

    acked = true;
    clearTimers();
    options.onStatusChange?.("closing");
    try {
      env.close();
    } catch {
      // Penutupan tab bisa ditahan peramban; timer 300ms akan menampilkan fallback ringkas.
    }
    closeTimer = env.setTimeout(() => {
      if (disposed) return;
      transport.dispose();
      options.onStatusChange?.("close-blocked");
    }, SSO_CLOSE_FALLBACK_MS);
  });

  const payload: SsoDoneMessage = options.error
    ? { type: "sso:done", requestId: options.requestId, ok: false, error: options.error }
    : { type: "sso:done", requestId: options.requestId, ok: true, next: safeNext };

  transport.send(payload);

  if (!acked && !disposed) {
    ackTimer = env.setTimeout(() => {
      if (disposed || acked) return;
      transport.dispose();
      options.onStatusChange?.("redirecting");
      env.replaceLocation(fallbackUrl);
    }, SSO_ACK_TIMEOUT_MS);
  }

  return () => {
    disposed = true;
    clearTimers();
    transport.dispose();
  };
}

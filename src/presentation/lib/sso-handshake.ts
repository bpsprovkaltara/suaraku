import {
  parseSsoError,
  sanitizeRequestId,
  SSO_CHANNEL_NAME,
  SSO_STORAGE_KEY,
  type SsoErrorCode,
} from "@/shared/config/accounts-sso";

const ACK_TIMEOUT_MS = 1000;
const CLOSE_CHECK_MS = 300;

/** Pesan antar-tab menurut kontrak SSO; tidak pernah memuat token atau data pribadi. */
type SsoMessage =
  | { type: "sso:ack"; requestId: string }
  | { type: "sso:done"; requestId: string; ok: true; next: string }
  | { type: "sso:done"; requestId: string; ok: false; error: SsoErrorCode };

/** `next` dari tab lain sengaja dibuang: tiap tab memakai tujuannya sendiri. */
function parseMessage(raw: unknown) {
  const { type, requestId: rid, ok, error } = Object(raw) as Record<string, unknown>;
  const requestId = sanitizeRequestId(rid);
  if (!requestId || (type !== "sso:ack" && type !== "sso:done")) return null;
  return { type, requestId, error: ok === true ? null : (parseSsoError(error) ?? "sso_denied") };
}

/** Pesan bisa tiba dua kali (channel dan storage), jadi penerimanya harus tahan pengulangan. */
function connect(onMessage: (message: NonNullable<ReturnType<typeof parseMessage>>) => void) {
  const receive = (raw: unknown) => {
    const message = parseMessage(raw);
    if (message) onMessage(message);
  };
  const channel = typeof BroadcastChannel === "undefined" ? null : new BroadcastChannel(SSO_CHANNEL_NAME);
  if (channel) channel.onmessage = (event) => receive(event.data);
  const onStorage = (event: StorageEvent) => {
    if (event.key === SSO_STORAGE_KEY && event.newValue) receive(JSON.parse(event.newValue));
  };
  window.addEventListener("storage", onStorage);

  return {
    send(message: SsoMessage) {
      channel?.postMessage(message);
      try {
        window.localStorage.setItem(SSO_STORAGE_KEY, JSON.stringify(message));
        window.localStorage.removeItem(SSO_STORAGE_KEY);
      } catch {
        // Penyimpanan bisa diblokir; peramban seperti itu sudah punya BroadcastChannel.
      }
    },
    close() {
      channel?.close();
      window.removeEventListener("storage", onStorage);
    },
  };
}

/** Buka login di tab penuh baru. `null` = tab diblokir peramban, jadi halaman ini sendiri yang berpindah. */
export function openSsoTab(next: string | null): string | null {
  const bytes = crypto.getRandomValues(new Uint8Array(16));
  const rid = Array.from(bytes, (byte) => byte.toString(16).padStart(2, "0")).join("");
  const startUrl = (query: Record<string, string>) =>
    `/auth/sso/start?${new URLSearchParams({ ...query, ...(next && { next }) })}`;
  if (window.open(startUrl({ mode: "tab", rid }), "_blank")) return rid;
  window.location.assign(startUrl({ mode: "redirect" }));
  return null;
}

/** Sisi halaman masuk: sesi berlaku untuk semua tab, sedangkan galat hanya untuk tab yang memulainya. */
export function listenForSso(on: {
  isMine: (requestId: string) => boolean;
  success: () => void;
  error: (error: SsoErrorCode) => void;
}): () => void {
  let succeeded = false;
  const tabs = connect(({ type, requestId, error }) => {
    // Galat milik tab lain tidak dibalas, supaya tab barunya menampilkannya sendiri.
    if (type !== "sso:done" || (error && !on.isMine(requestId))) return;
    tabs.send({ type: "sso:ack", requestId });
    if (error) on.error(error);
    else if (!succeeded) {
      succeeded = true;
      on.success();
    }
  });
  return tabs.close;
}

/** Sisi tab baru: laporkan hasil, lalu tutup diri hanya setelah ada tab yang membalas. */
export function reportSsoResult(
  { requestId, next, error }: { requestId: string; next: string; error: SsoErrorCode | null },
  on: { ack: () => void; stillOpen: () => void; noAck: () => void },
): () => void {
  let timer = setTimeout(() => {
    tabs.close();
    on.noAck();
  }, ACK_TIMEOUT_MS);
  const tabs = connect((message) => {
    if (message.type !== "sso:ack" || message.requestId !== requestId) return;
    clearTimeout(timer);
    tabs.close();
    timer = setTimeout(on.stillOpen, CLOSE_CHECK_MS);
    on.ack();
  });
  tabs.send(
    error ? { type: "sso:done", requestId, ok: false, error } : { type: "sso:done", requestId, ok: true, next },
  );
  return () => {
    clearTimeout(timer);
    tabs.close();
  };
}

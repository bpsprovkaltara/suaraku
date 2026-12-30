/**
 * Peramban tiruan untuk batas HTTP autentikasi: setiap permintaan melewati
 * `src/proxy.ts` asli lalu handler Auth.js asli, dengan toples cookie sendiri.
 * Impor berkas ini sebelum modul aplikasi: `next/headers` dibaca dari cookie permintaan terakhir.
 */
import { mock } from "bun:test";
import { NextRequest, NextResponse } from "next/server";

export const ORIGIN = "http://localhost:3003";

let cookiePermintaan = "";
/** Cookie yang ditulis route handler lewat `cookies()`; Next.js menggabungkannya ke respons. */
let cookieBalasan = new NextResponse();
mock.module("next/headers", () => ({
  headers: async () => new Headers({ cookie: cookiePermintaan, host: "localhost:3003", "x-forwarded-proto": "http" }),
  cookies: async () => {
    const permintaan = new NextRequest(ORIGIN, { headers: { cookie: cookiePermintaan } }).cookies;
    return {
      get: (nama: string) => permintaan.get(nama),
      getAll: () => permintaan.getAll(),
      has: (nama: string) => permintaan.has(nama),
      set: (...isi: Parameters<NextResponse["cookies"]["set"]>) => cookieBalasan.cookies.set(...isi),
    };
  },
}));

type Penangan = (req: NextRequest) => Response | Promise<Response>;
/** `rute`: route handler GET lain menurut path-nya. */
export type Aplikasi = { proxy: Penangan; GET: Penangan; POST: Penangan; rute: Record<string, Penangan> };
type Permintaan = { method?: string; body?: URLSearchParams | string; headers?: Record<string, string> };

export class Peramban {
  private readonly toples = new Map<string, { nilai: string; habis: number }>();

  constructor(private readonly app: Aplikasi) {}

  cookie(): string {
    return [...this.toples]
      .filter(([, c]) => c.habis > Date.now())
      .map(([nama, c]) => `${nama}=${c.nilai}`)
      .join("; ");
  }

  /** Cookie `state`/PKCE Auth.js habis masa berlakunya. */
  habiskanState(): void {
    for (const nama of this.toples.keys()) if (/authjs\.(state|pkce)/.test(nama)) this.toples.delete(nama);
  }

  private simpan(res: Response): void {
    for (const baris of res.headers.getSetCookie()) {
      const [pasangan, ...atribut] = baris.split("; ");
      const batas = pasangan.indexOf("=");
      const attr = (nama: string) =>
        atribut.find((a) => a.toLowerCase().startsWith(`${nama}=`))?.slice(nama.length + 1);
      const umur = attr("max-age");
      const kedaluwarsa = attr("expires");
      this.toples.set(pasangan.slice(0, batas), {
        nilai: pasangan.slice(batas + 1),
        habis: umur ? Date.now() + Number(umur) * 1000 : kedaluwarsa ? Date.parse(kedaluwarsa) : Infinity,
      });
    }
  }

  /** Satu permintaan tanpa mengikuti pengalihan. `null` = proxy meneruskan ke halaman. */
  async minta(path: string, init: Permintaan = {}): Promise<Response | null> {
    const buat = () =>
      new NextRequest(new URL(path, ORIGIN), {
        ...init,
        headers: {
          cookie: this.cookie(),
          "sec-fetch-site": "same-origin",
          "content-type": typeof init.body === "string" ? "application/json" : "application/x-www-form-urlencoded",
          ...init.headers,
        },
      });
    const gerbang = await this.app.proxy(buat());
    this.simpan(gerbang);
    // Server component membaca cookie permintaan ini lewat `next/headers`.
    cookiePermintaan = this.cookie();
    if (!gerbang.headers.has("x-middleware-next")) return gerbang;
    const { pathname } = new URL(path, ORIGIN);
    const auth = pathname.startsWith("/api/auth/") && (init.method === "POST" ? this.app.POST : this.app.GET);
    const penangan = auth || this.app.rute[pathname];
    if (!penangan) return null;
    cookieBalasan = new NextResponse();
    const res = await penangan(buat());
    this.simpan(cookieBalasan);
    this.simpan(res);
    return res;
  }

  /** Isi `/api/auth/session` seperti yang dibaca JavaScript klien. */
  async sesi() {
    return (await this.minta("/api/auth/session"))!.json();
  }

  /** `useSession().update(data)` di klien. */
  async perbaruiSesi(data: Record<string, unknown>) {
    const { csrfToken } = await (await this.minta("/api/auth/csrf"))!.json();
    const body = JSON.stringify({ csrfToken, data });
    return (await this.minta("/api/auth/session", { method: "POST", body }))!.json();
  }

  async kirim(path: string, isi: Record<string, string>): Promise<Response> {
    const { csrfToken } = await (await this.minta("/api/auth/csrf"))!.json();
    return (await this.minta(path, { method: "POST", body: new URLSearchParams({ csrfToken, ...isi }) }))!;
  }
}

/** Path + query tujuan pengalihan. */
export function tujuan(res: Response | null): string {
  const url = new URL(res?.headers.get("location") ?? "", ORIGIN);
  return url.origin === ORIGIN ? url.pathname + url.search : url.href;
}

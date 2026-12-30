import { beforeEach, describe, expect, it, mock } from "bun:test";
import { renderToStaticMarkup } from "react-dom/server";

let user: object | null;
mock.module("next/font/google", () => ({ Albert_Sans: () => ({ variable: "font-uji" }) }));
mock.module("next/navigation", () => ({
  redirect: (url: string) => {
    throw new Error(`KE:${url}`);
  },
}));
mock.module("@/application/auth/login-session", () => ({ getLoginSession: async () => ({ user, inactive: false }) }));

const { default: SsoCompletePage } = await import("@/app/auth/sso/complete/page");
const { SsoStillOpen } = await import("@/app/auth/sso/complete/sso-complete-client");
const RID = "rid-valid-001";
const buka = async (query: Record<string, string>) =>
  renderToStaticMarkup(await SsoCompletePage({ searchParams: Promise.resolve(query) }));

describe("halaman /auth/sso/complete", () => {
  beforeEach(() => {
    user = { id: "1" };
  });

  it("tanpa rid yang sah langsung menuju alamat aman", async () => {
    await expect(buka({ next: "/tiket/T-1" })).rejects.toThrow("KE:/tiket/T-1");
    await expect(buka({ rid: "buruk<x>", next: "https://jahat.example" })).rejects.toThrow("KE:/beranda");
    await expect(buka({ error: "toString", next: "/tiket/T-1" })).rejects.toThrow(
      "KE:/login?sso_error=sso_denied&next=%2Ftiket%2FT-1",
    );
  });

  it("tidak mengabarkan keberhasilan bila peramban ini tidak punya sesi", async () => {
    user = null;
    await expect(buka({ rid: RID, next: "/forum" })).rejects.toThrow("KE:/forum");
    expect(await buka({ rid: RID, error: "no_access" })).toContain("Menyelesaikan proses masuk");
  });

  it("mengumumkan statusnya ke pembaca layar", async () => {
    const html = await buka({ rid: RID });
    expect(html).toContain('role="status"');
    expect(html).toContain("Menyelesaikan proses masuk");
  });

  it("menjelaskan bahwa aplikasi terbuka di tab utama bila tab ini tidak bisa ditutup", () => {
    const berhasil = renderToStaticMarkup(<SsoStillOpen target="/tiket/T-54" error={null} />);
    expect(berhasil).toContain("Aplikasi sudah terbuka di tab utama Anda.");
    expect(berhasil).toContain('href="/tiket/T-54"');
    const gagal = renderToStaticMarkup(<SsoStillOpen target="/login?sso_error=no_access" error="no_access" />);
    expect(gagal).toContain("Belum berhasil masuk");
    expect(gagal).toContain("Kembali ke halaman masuk");
  });
});

import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { afterEach, describe, expect, it, mock } from "bun:test";

const redirectMock = mock((url: string) => {
  throw new Error(`NEXT_REDIRECT:${url}`);
});

mock.module("next/font/google", () => ({ Albert_Sans: () => ({ variable: "font-uji" }) }));
mock.module("next/navigation", () => ({ redirect: redirectMock }));

const { default: SsoCompletePage } = await import("@/app/auth/sso/complete/page");
const { SsoCompleteClient } = await import("@/app/auth/sso/complete/sso-complete-client");

describe("halaman /auth/sso/complete", () => {
  afterEach(() => {
    redirectMock.mockClear();
  });

  it("mengalihkan langsung ke tujuan aman bila rid tidak ada atau tidak sah", async () => {
    await expect(
      SsoCompletePage({ searchParams: Promise.resolve({ next: "/tiket/T-1" }) }),
    ).rejects.toThrow("NEXT_REDIRECT:/tiket/T-1");

    await expect(
      SsoCompletePage({ searchParams: Promise.resolve({ rid: "buruk<x>", next: "https://jahat.example" }) }),
    ).rejects.toThrow("NEXT_REDIRECT:/beranda");

    await expect(
      SsoCompletePage({ searchParams: Promise.resolve({ error: "no_access" }) }),
    ).rejects.toThrow("NEXT_REDIRECT:/login?sso_error=no_access");

    await expect(
      SsoCompletePage({ searchParams: Promise.resolve({ error: "tidak-dikenal" }) }),
    ).rejects.toThrow("NEXT_REDIRECT:/login?sso_error=sso_denied");
  });

  it("merender halaman penyelesaian ringan dengan wilayah status pembaca layar bila rid sah", async () => {
    const html = renderToStaticMarkup(
      await SsoCompletePage({
        searchParams: Promise.resolve({ rid: "rid-valid-001", next: "/tiket/T-54" }),
      }),
    );
    expect(html).toContain('class="landing font-uji');
    expect(html).toContain('role="status"');
    expect(html).toContain('aria-live="polite"');
    expect(html).toContain("Menyelesaikan proses masuk");
  });

  it("menampilkan kartu ringkas dan tombol sekunder Buka di tab ini saat penutupan tab ditahan", () => {
    const html = renderToStaticMarkup(
      createElement(SsoCompleteClient, {
        requestId: "rid-valid-001",
        next: "/tiket/T-54",
        error: null,
        initialStatus: "close-blocked",
      }),
    );
    expect(html).toContain("Berhasil masuk — aplikasi sudah terbuka di tab utama Anda. Anda dapat menutup tab ini.");
    expect(html).toContain("Buka di tab ini");
    expect(html).toContain('href="/tiket/T-54"');
  });

  it("menampilkan pemberitahuan ringkas dan tautan kembali ke /login saat galat dan penutupan tab ditahan", () => {
    const html = renderToStaticMarkup(
      createElement(SsoCompleteClient, {
        requestId: "rid-valid-001",
        next: "/beranda",
        error: "no_access",
        initialStatus: "close-blocked",
      }),
    );
    expect(html).toContain("tab utama Anda");
    expect(html).toContain("Kembali ke halaman masuk");
    expect(html).toContain('href="/login?sso_error=no_access"');
  });
});

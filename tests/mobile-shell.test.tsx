import { renderToStaticMarkup } from "react-dom/server";
import { createElement, type FC, type ReactNode } from "react";
import { afterEach, beforeEach, describe, expect, it, mock } from "bun:test";

const usePathname = mock();
const useNotifications = mock();
const useMyTickets = mock();

mock.module("next/navigation", () => ({ usePathname, useRouter: () => ({ push: mock() }) }));
mock.module("@/presentation/hooks/use-notifications", () => ({ useNotifications }));
mock.module("@/presentation/hooks/use-tickets", () => ({ useMyTickets }));

const { MobileShell } = await import("@/presentation/components/mobile/mobile-shell");
// createElement menerima children sebagai argumen ketiga; tipe props MobileShell mewajibkannya di props.
const Shell = MobileShell as unknown as FC<{ webHref: string; children?: ReactNode }>;
const { notificationBellLabel } = await import("@/presentation/components/mobile/mobile-notification-bell");
const { MobileBeranda, urutkanLaporan } = await import("@/presentation/components/mobile/mobile-beranda");

function row(kode: string, status: string, updatedAt: string) {
  return {
    id: kode,
    kode,
    judul: `Laporan ${kode}`,
    status,
    prioritas: "SEDANG",
    updatedAt,
    rating: null,
    kategori: { slug: "sarpras", label: "Sarana & Prasarana", icon: "building", bidangColor: "32 95% 44%" },
    assignee: null,
  } as never;
}

describe("MobileShell", () => {
  beforeEach(() => {
    usePathname.mockReturnValue("/m/lapor");
    useNotifications.mockReturnValue({ data: { items: [], unreadCount: 3 } });
  });
  afterEach(() => mock.clearAllMocks());

  it("menandai tab aktif dan menampilkan jumlah notifikasi", () => {
    const html = renderToStaticMarkup(
      createElement(Shell, { webHref: "/tiket-saya" }, createElement("p", null, "isi")),
    );
    expect(html).toContain('aria-label="Navigasi utama"');
    expect(html).toMatch(/aria-current="page"[^>]*href="\/m\/lapor"|href="\/m\/lapor"[^>]*aria-current="page"/);
    expect(html).toContain('aria-label="Notifikasi, 3 belum dibaca"');
    expect(html).toContain('href="/tiket-saya"');
    expect(html).toContain("isi");
  });
});

describe("notificationBellLabel", () => {
  it("menyebut jumlah hanya bila ada yang belum dibaca", () => {
    expect(notificationBellLabel(0)).toBe("Notifikasi");
    expect(notificationBellLabel(2)).toBe("Notifikasi, 2 belum dibaca");
  });
});

describe("MobileBeranda", () => {
  afterEach(() => mock.clearAllMocks());

  it("mengurutkan laporan aktif sebelum yang ditutup, lalu yang terbaru", () => {
    const urut = urutkanLaporan([
      row("A", "DITUTUP", "2026-12-28T10:00:00.000Z"),
      row("B", "BARU", "2026-12-27T10:00:00.000Z"),
      row("C", "DIPROSES", "2026-12-28T09:00:00.000Z"),
    ]);
    expect(urut.map((t) => t.kode)).toEqual(["C", "B", "A"]);
  });

  it("menampilkan ajakan lapor dan daftar laporan", () => {
    useMyTickets.mockReturnValue({
      data: [row("TKT-2026-0001", "BARU", "2026-12-28T10:00:00.000Z")],
      isLoading: false,
      isError: false,
      refetch: mock(),
    });
    const html = renderToStaticMarkup(createElement(MobileBeranda, { namaDepan: "Rina" }));
    expect(html).toContain("Halo, Rina");
    expect(html).toContain('href="/m/lapor"');
    expect(html).toContain('href="/m/tiket/TKT-2026-0001"');
  });

  it("menampilkan keadaan kosong", () => {
    useMyTickets.mockReturnValue({ data: [], isLoading: false, isError: false, refetch: mock() });
    const html = renderToStaticMarkup(createElement(MobileBeranda, { namaDepan: "Rina" }));
    expect(html).toContain("Belum ada laporan");
  });
});

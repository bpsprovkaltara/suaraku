import { renderToStaticMarkup } from "react-dom/server";
import { createElement } from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const { usePathname, useRouter, useSession, useGlobalSearch } = vi.hoisted(() => ({
  usePathname: vi.fn(),
  useRouter: vi.fn(),
  useSession: vi.fn(),
  useGlobalSearch: vi.fn(),
}));

vi.mock("next/navigation", () => ({ usePathname, useRouter }));
vi.mock("next-auth/react", () => ({ useSession }));
vi.mock("@/presentation/hooks/use-search", () => ({ useGlobalSearch, MIN_QUERY: 2 }));

import { TopbarSearch, buildSeeAllHref } from "@/presentation/components/topbar-search";

function render() {
  return renderToStaticMarkup(createElement(TopbarSearch));
}

describe("TopbarSearch", () => {
  beforeEach(() => {
    usePathname.mockReturnValue("/tiket-saya");
    useRouter.mockReturnValue({ push: vi.fn() });
    useSession.mockReturnValue({ data: { user: { role: "PEGAWAI", bidangId: null } } });
    useGlobalSearch.mockReturnValue({
      data: undefined,
      isFetching: false,
      isError: false,
    });
  });
  afterEach(() => {
    vi.clearAllMocks();
  });

  it("merender input dengan aria-label dan placeholder global", () => {
    const html = render();
    expect(html).toContain('aria-label="Pencarian global"');
    expect(html).toContain("Cari tiket, aspirasi, basis pengetahuan");
    // Tidak ada clear button saat input kosong (SSR → q="").
    expect(html).not.toContain('aria-label="Hapus pencarian"');
  });

  it("tidak merender dropdown saat q kosong", () => {
    const html = render();
    // id listbox hanya muncul bila dropdown open; q kosong di SSR tidak memicu.
    expect(html).not.toContain('id="t-tsearch-listbox"');
  });

  it("hook useGlobalSearch dipanggil dengan string kosong dan limit dropdown saat mount awal", () => {
    render();
    expect(useGlobalSearch).toHaveBeenCalledWith("", 5);
  });
});

describe("buildSeeAllHref", () => {
  it("tiket → /kotak-masuk untuk role dengan akses inbox", () => {
    expect(buildSeeAllHref("tiket", "vpn", "ADMIN", "b1")).toBe("/kotak-masuk?q=vpn");
    expect(buildSeeAllHref("tiket", "vpn", "SUPERADMIN", null)).toBe("/kotak-masuk?q=vpn");
  });

  it("tiket → /tiket-saya untuk role tanpa akses inbox", () => {
    expect(buildSeeAllHref("tiket", "vpn", "PEGAWAI", null)).toBe("/tiket-saya?q=vpn");
    expect(buildSeeAllHref("tiket", "vpn", undefined, null)).toBe("/tiket-saya?q=vpn");
  });

  it("aspirasi → /forum dengan q", () => {
    expect(buildSeeAllHref("aspirasi", "dispenser", "PEGAWAI", null)).toBe("/forum?q=dispenser");
  });

  it("kb → /kb dengan tab bahan dan q", () => {
    expect(buildSeeAllHref("kb", "password", "PEGAWAI", null)).toBe("/kb?tab=bahan&q=password");
  });
});

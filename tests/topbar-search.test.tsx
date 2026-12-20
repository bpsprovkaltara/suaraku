import { renderToStaticMarkup } from "react-dom/server";
import { createElement } from "react";
import { afterEach, beforeEach, describe, expect, it, mock } from "bun:test";

const { usePathname, useRouter, useSession, useGlobalSearch } = {
  usePathname: mock(),
  useRouter: mock(),
  useSession: mock(),
  useGlobalSearch: mock(),
};

mock.module("next/navigation", () => ({ usePathname, useRouter }));
mock.module("next-auth/react", () => ({ useSession }));
mock.module("@/presentation/hooks/use-search", () => ({ useGlobalSearch, MIN_QUERY: 2 }));

const { TopbarSearch, buildSeeAllHref } = await import("@/presentation/components/topbar-search");

function render() {
  return renderToStaticMarkup(createElement(TopbarSearch));
}

describe("TopbarSearch", () => {
  beforeEach(() => {
    usePathname.mockReturnValue("/tiket-saya");
    useRouter.mockReturnValue({ push: mock() });
    useSession.mockReturnValue({ data: { user: { role: "PEGAWAI", bidangId: null } } });
    useGlobalSearch.mockReturnValue({
      data: undefined,
      isFetching: false,
      isError: false,
    });
  });
  afterEach(() => {
    mock.clearAllMocks();
  });

  it("merender input pencarian global dengan placeholder", () => {
    const html = render();
    expect(html).toContain("Cari tiket, aspirasi, basis pengetahuan");
    expect(html).toContain("Pencarian global");
  });

  it("tidak merender panel hasil saat query kosong", () => {
    const html = render();
    expect(html).not.toContain("Lihat semua tiket");
    expect(html).not.toContain("t-tsearch-listbox");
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

import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "bun:test";

import { isClientRouteChange, type LinkClick } from "@/presentation/components/navigation-progress";
import { SwitchReveal } from "@/presentation/components/switch-reveal";
import { useNewKeys } from "@/presentation/hooks/use-new-keys";

const HERE = "https://suaraku.example.test/kotak-masuk?tab=terbuka";

function click(overrides: Partial<LinkClick> = {}): LinkClick {
  return { button: 0, modified: false, href: "/tiket-saya", target: null, download: false, ...overrides };
}

describe("isClientRouteChange", () => {
  it("menyala untuk tautan internal ke rute lain", () => {
    expect(isClientRouteChange(click(), HERE)).toBe(true);
    expect(isClientRouteChange(click({ href: "/kotak-masuk?tab=ditutup" }), HERE)).toBe(true);
    expect(isClientRouteChange(click({ target: "_self" }), HERE)).toBe(true);
  });

  it("diam untuk rute yang sama, hash, tab baru, unduhan, klik bermodifier, dan situs luar", () => {
    expect(isClientRouteChange(click({ href: "/kotak-masuk?tab=terbuka" }), HERE)).toBe(false);
    expect(isClientRouteChange(click({ href: "#main-content" }), HERE)).toBe(false);
    expect(isClientRouteChange(click({ target: "_blank" }), HERE)).toBe(false);
    expect(isClientRouteChange(click({ download: true }), HERE)).toBe(false);
    expect(isClientRouteChange(click({ modified: true }), HERE)).toBe(false);
    expect(isClientRouteChange(click({ button: 1 }), HERE)).toBe(false);
    expect(isClientRouteChange(click({ href: "https://example.org/x" }), HERE)).toBe(false);
    expect(isClientRouteChange(click({ href: null }), HERE)).toBe(false);
  });
});

describe("SwitchReveal", () => {
  it("tidak menganimasikan render pertama (transisi halaman sudah menampilkannya)", () => {
    const html = renderToStaticMarkup(
      <SwitchReveal switchKey="tiket" className="x">
        Isi
      </SwitchReveal>,
    );
    expect(html).toBe('<div class="x">Isi</div>');
  });
});

function NewKeysProbe({ keys, ready }: { keys: string[]; ready: boolean }) {
  const isNew = useNewKeys(keys, ready);
  return <>{keys.map((k) => `${k}:${isNew(k) ? "baru" : "awal"}`).join(",")}</>;
}

describe("useNewKeys", () => {
  it("item yang ada saat data siap dianggap awal, bukan baru", () => {
    expect(renderToStaticMarkup(<NewKeysProbe keys={["a", "b"]} ready />)).toBe("a:awal,b:awal");
  });

  it("belum menandai apa pun sebelum data siap", () => {
    expect(renderToStaticMarkup(<NewKeysProbe keys={[]} ready={false} />)).toBe("");
  });
});

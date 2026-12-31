import { existsSync } from "node:fs";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, mock } from "bun:test";

mock.module("next/font/google", () => ({ Albert_Sans: () => ({ variable: "font-uji" }) }));

import { aim, locate } from "@/presentation/components/landing/view";

const { default: Home } = await import("@/app/page");

describe("halaman depan", () => {
  // Render server tanpa window: letak elemen tidak boleh bergantung pada matchMedia.
  const html = renderToStaticMarkup(createElement(Home));

  it("menampilkan judul dan tautan masuk", () => {
    expect(html).toContain("Suara kecil pun sampai.");
    expect(html.match(/href="\/login"/g)).toHaveLength(2);
  });

  it("menampilkan layar pertama dari HTML awal, tanpa menunggu skrip", () => {
    const hero = html.slice(html.indexOf("<header"), html.indexOf("</section>"));
    expect(hero).toContain("Tempat pegawai BPS Kalimantan Utara");
    // Motion menulis keadaan tersembunyinya sebagai gaya inline.
    expect(hero).not.toContain("opacity:0");
  });

  it("menyebut isinya sebagai contoh dan tidak mengirim apa pun", () => {
    expect(html).toContain("adalah contoh.");
    expect(html).not.toContain("action=");
  });

  it("menyertakan gambar diam pembuka dan menyediakan berkas untuk setiap bab", () => {
    expect(html).toContain('src="/landing/air-0-lebar.webp"');
    expect(html.match(/<picture/g)).toHaveLength(1);
    for (const name of ["0", "1", "2", "2b", "3", "4", "5"])
      for (const shape of ["lebar", "sedang", "tegak"]) expect(existsSync(`public/landing/air-${name}-${shape}.webp`)).toBe(true);
  });

  it("meletakkan tulisan tepat di titik airnya, juga tanpa adegan 3D", () => {
    const view = aim(8, 45, 2, 10, 1.6);
    const [x, y] = locate([2, 10], view, 1600, 1000);
    expect(x).toBeCloseTo(800);
    expect(y).toBeCloseTo(500);
    expect(locate([3, 10], view, 1600, 1000)[0]).toBeGreaterThan(800);
    expect(locate([2, 14], view, 1600, 1000)[1]).toBeLessThan(500);
    // Layar tegak melihat dari lebih tinggi.
    expect(aim(8, 45, 2, 10, 0.5).eye[1]).toBeCloseTo(13.6);
  });
});

import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, mock } from "bun:test";

mock.module("next/font/google", () => ({ Albert_Sans: () => ({ variable: "font-uji" }) }));

const { default: Home } = await import("@/app/page");

describe("halaman depan", () => {
  // Render server tanpa window: letak elemen tidak boleh bergantung pada matchMedia.
  const html = renderToStaticMarkup(createElement(Home));

  it("menampilkan judul dan tautan masuk", () => {
    expect(html).toContain("Suara kecil pun sampai.");
    expect(html.match(/href="\/login"/g)).toHaveLength(2);
  });

  it("menyebut isinya sebagai contoh dan tidak mengirim apa pun", () => {
    expect(html).toContain("adalah contoh.");
    expect(html).not.toContain("action=");
  });
});

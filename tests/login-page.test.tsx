import { existsSync } from "node:fs";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, mock } from "bun:test";

mock.module("next/font/google", () => ({ Albert_Sans: () => ({ variable: "font-uji" }) }));
mock.module("next/navigation", () => ({ useSearchParams: () => new URLSearchParams() }));
mock.module("@/app/login/actions", () => ({ loginAction: mock() }));

const { default: LoginPage } = await import("@/app/login/page");

describe("halaman masuk", () => {
  const html = renderToStaticMarkup(createElement(LoginPage));

  it("memakai gaya halaman depan dan logonya kembali ke sana", () => {
    expect(html).toContain('class="landing font-uji');
    expect(html).toMatch(/<a [^>]*href="\/"/);
    expect(html).toContain("Masuk ke Suaraku");
    expect(html).toContain("Suara kecil pun sampai.");
  });

  it("menyertakan gambar diam air untuk peramban tanpa WebGL", () => {
    const [, file] = html.match(/src="(\/landing\/[^"]+)"/) ?? [];
    expect(file).toBeDefined();
    expect(existsSync(`public${file}`)).toBe(true);
  });
});

import { renderToStaticMarkup } from "react-dom/server";
import { createElement } from "react";
import { describe, expect, it, mock } from "bun:test";

const { useSearchParams } = {
  useSearchParams: mock(),
};

mock.module("next/navigation", () => ({ useSearchParams }));
mock.module("@/app/login/actions", () => ({ loginAction: mock() }));

const { LoginForm } = await import("@/app/login/login-form");

function renderWithNext(next: string) {
  useSearchParams.mockReturnValue(new URLSearchParams(next ? { next } : {}));
  return renderToStaticMarkup(createElement(LoginForm));
}

describe("LoginForm", () => {
  it("selalu menampilkan tautan Daftar dan meneruskan next apa adanya", () => {
    const html = renderWithNext("/v/s/abc123");
    expect(html).toContain("Daftar di sini");
    expect(html).toContain('href="/daftar?next=%2Fv%2Fs%2Fabc123"');
  });

  it("tetap menampilkan tautan Daftar saat next kosong", () => {
    const html = renderWithNext("");
    expect(html).toContain("Daftar di sini");
    expect(html).toContain('href="/daftar?next="');
  });

  it("tetap menampilkan tautan Daftar untuk next berupa path lain", () => {
    const html = renderWithNext("/tiket-saya");
    expect(html).toContain("Daftar di sini");
    expect(html).toContain('href="/daftar?next=%2Ftiket-saya"');
  });

  it("menyediakan tombol berlabel untuk menampilkan kata sandi", () => {
    const html = renderWithNext("");
    const input = html.match(/<input[^>]*id="password"[^>]*>/)?.[0];
    expect(input).toContain('type="password"');
    expect(html).toMatch(/<button type="button" aria-label="Tampilkan kata sandi"/);
  });
});

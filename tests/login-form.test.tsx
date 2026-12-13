import { renderToStaticMarkup } from "react-dom/server";
import { createElement } from "react";
import { describe, expect, it, vi } from "bun:test";
import { hoisted } from "./helpers/bun-compat";

const { useSearchParams } = hoisted(() => ({
  useSearchParams: vi.fn(),
}));

vi.mock("next/navigation", () => ({ useSearchParams }));
vi.mock("@/app/login/actions", () => ({ loginAction: vi.fn() }));

import { LoginForm } from "@/app/login/login-form";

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
});

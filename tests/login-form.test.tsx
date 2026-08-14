import { renderToStaticMarkup } from "react-dom/server";
import { createElement } from "react";
import { describe, expect, it, vi } from "vitest";

const { useSearchParams } = vi.hoisted(() => ({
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
  it("menampilkan tautan Daftar saat next berupa share-link voting", () => {
    const html = renderWithNext("/v/s/abc123");
    expect(html).toContain("Daftar di sini");
    expect(html).toContain('href="/daftar?next=%2Fv%2Fs%2Fabc123"');
  });

  it("tidak menampilkan tautan Daftar saat next kosong", () => {
    const html = renderWithNext("");
    expect(html).not.toContain("Daftar di sini");
  });

  it("tidak menampilkan tautan Daftar saat next berupa path terproteksi biasa", () => {
    const html = renderWithNext("/tiket-saya");
    expect(html).not.toContain("Daftar di sini");
  });
});

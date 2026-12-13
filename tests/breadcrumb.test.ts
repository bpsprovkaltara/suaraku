import { renderToStaticMarkup } from "react-dom/server";
import { createElement } from "react";
import { afterEach, describe, expect, it, vi } from "bun:test";
import { hoisted } from "./helpers/bun-compat";

import type { NavItem } from "@/application/rbac/nav";
import { Breadcrumb } from "@/presentation/components/breadcrumb";

const { usePathname } = hoisted(() => ({
  usePathname: vi.fn(),
}));

vi.mock("next/navigation", () => ({
  usePathname,
}));

const nav: NavItem[] = [
  { section: "Layanan" },
  {
    id: "tiket-saya",
    label: "Tiket Saya",
    icon: "ticket",
    href: "/tiket-saya",
  },
];

describe("Breadcrumb", () => {
  afterEach(() => {
    usePathname.mockReset();
  });

  it("resets list styling and preserves the current detail label", () => {
    usePathname.mockReturnValue("/tiket/TKT-2026-0322");

    const html = renderToStaticMarkup(createElement(Breadcrumb, { nav }));

    expect(html).toContain("m-0");
    expect(html).toContain("list-none");
    expect(html).toContain("p-0");
    expect(html).toContain("font-medium text-content-secondary");
    expect(html).toContain("font-semibold text-foreground");
    expect(html).toContain("gap-1.5 shrink-0");
    expect(html).toMatch(/Layanan.*Tiket Saya.*TKT-2026-0322/);
  });
});

import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "bun:test";

import { INBOX_SUMMARY_ITEMS, InboxSummary } from "@/presentation/components/inbox-summary";

const STATS = { baru: 3, diproses: 5, belumDitugaskan: 2, selesai: 11 };
const noop = () => {};

function render(props: Partial<Parameters<typeof InboxSummary>[0]> = {}) {
  return renderToStaticMarkup(
    <InboxSummary stats={STATS} loading={false} active="semua" onToggle={noop} {...props} />,
  );
}

describe("InboxSummary", () => {
  it("menampilkan empat angka berlabel sebagai tombol filter, tanpa kartu", () => {
    const html = render();
    expect(html).toContain('role="group"');
    expect(html).toContain('aria-label="Ringkasan tiket"');
    expect(html.match(/<button/g)).toHaveLength(4);
    expect(html).not.toContain('data-slot="card"');
    for (const item of INBOX_SUMMARY_ITEMS) expect(html).toContain(item.label.replace("&", "&amp;"));
    expect(html).toContain("Selesai &amp; ditutup");
    for (const n of ["3", "5", "2", "11"]) {
      expect(html).toContain(`<span class="t-sumstrip__value">${n}</span>`);
    }
  });

  it("menandai angka yang sedang menyaring tabel", () => {
    const html = render({ active: "belumDitugaskan" });
    expect(html.match(/aria-pressed="true"/g)).toHaveLength(1);
    expect(html).toMatch(/is-active" aria-pressed="true"[^>]*>.*?Belum ditugaskan/);
  });

  it("menampilkan tanda pisah selama memuat atau bila data belum ada", () => {
    expect(render({ loading: true }).match(/t-sumstrip__value">–</g)).toHaveLength(4);
    expect(render({ stats: undefined }).match(/t-sumstrip__value">–</g)).toHaveLength(4);
  });

  it("memakai cincin untuk irisan lintas status dan titik untuk status", () => {
    const html = render();
    expect(html.match(/t-sum-ring/g)).toHaveLength(1);
    expect(html.match(/t-sum-dot/g)).toHaveLength(3);
  });
});

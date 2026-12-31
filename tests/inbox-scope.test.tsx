import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "bun:test";

import { INBOX_SCOPES, InboxScope } from "@/presentation/components/inbox-scope";

// `selesai` dari server memuat tiket yang sudah ditutup.
const COUNTS = { terbuka: 1240, baru: 3, diproses: 5, belumDitugaskan: 2, selesai: 11, ditutup: 7 };

function render(props: Partial<Parameters<typeof InboxScope>[0]> = {}) {
  return renderToStaticMarkup(<InboxScope counts={COUNTS} active="terbuka" onSelect={() => {}} {...props} />);
}

const texts = (html: string) =>
  [...html.matchAll(/<button[^>]*>(.*?)<\/button>/g)].map((m) => m[1].replace(/<[^>]+>/g, " ").replace(/\s+/g, " ").trim());

describe("InboxScope", () => {
  it("menampilkan jumlah yang sama dengan isi tabel tiap cakupan", () => {
    expect(texts(render())).toEqual([
      "Terbuka 1.240",
      "Baru 3",
      "Diproses 5",
      "Belum ditugaskan 2",
      "Selesai 4",
      "Ditutup 7",
    ]);
  });

  it("menandai satu cakupan yang sedang dipilih", () => {
    const html = render({ active: "belumDitugaskan" });
    expect(html.match(/aria-pressed="true"/g)).toHaveLength(1);
    expect(html).toMatch(/aria-pressed="true"[^>]*>Belum ditugaskan/);
  });

  it("menampilkan tanda pisah selama jumlahnya dimuat", () => {
    expect(texts(render({ counts: undefined })).every((text) => text.endsWith("–"))).toBe(true);
  });

  it("menghitung yang belum ditugaskan hanya dari tiket terbuka", () => {
    expect(INBOX_SCOPES.find((scope) => scope.id === "belumDitugaskan")?.filter).toEqual({
      statusNot: "DITUTUP",
      assignee: "none",
    });
  });
});

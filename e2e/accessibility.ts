/**
 * Smoke aksesibilitas (TESTING.md §5): axe dengan tag WCAG 2.0/2.1/2.2 A dan
 * AA; pelanggaran berdampak serious atau critical menggagalkan test. Aturan
 * yang dikenal gagal hanya boleh dimatikan per aturan, dengan tautan issue.
 */
import AxeBuilder from "@axe-core/playwright";
import { expect, type Page } from "@playwright/test";

const WCAG_TAGS = ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22a", "wcag22aa"];

// Pelanggaran yang dikenal; hapus entri saat issue-nya selesai.
const DISABLED_RULES = [
  "color-contrast", // token content-tertiary: https://github.com/bpsprovkaltara/design-system/issues/28
  "aria-valid-attr-value", // dua sebab: command palette DS https://github.com/bpsprovkaltara/design-system/issues/29 dan Tabs-filter tanpa TabsContent di suaraku https://github.com/bpsprovkaltara/suaraku/issues/15
  "scrollable-region-focusable", // <main> AppShell DS: https://github.com/bpsprovkaltara/design-system/issues/33
];

/** `scope`: batasi ke satu bagian, mis. menu modal yang menyembunyikan sisa halaman (aria-hidden) sambil mengunci fokus. */
export async function checkAccessibility(page: Page, scope?: string): Promise<void> {
  // Animasi masuk (Motion) memudarkan teks; scan setelah animasi berhingga selesai, bukan di tengah fade.
  // Animasi yang mengikuti gulir tidak pernah selesai, jadi tidak ditunggu.
  await page.evaluate(() =>
    Promise.all(
      document
        .getAnimations()
        .filter((a) => a.timeline instanceof DocumentTimeline && a.effect?.getTiming().iterations !== Infinity)
        .map((a) => a.finished),
    ),
  );
  const builder = new AxeBuilder({ page }).withTags(WCAG_TAGS).disableRules(DISABLED_RULES);
  const result = await (scope ? builder.include(scope) : builder).analyze();
  const serious = result.violations
    .filter((v) => v.impact === "serious" || v.impact === "critical")
    .map((v) => `${v.id} (${v.impact}): ${v.nodes.map((n) => n.target.join(" ")).join(", ")}`);
  expect(serious, `pelanggaran axe di ${page.url()}`).toEqual([]);
}

import { renderToStaticMarkup } from "react-dom/server";
import { createElement } from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "bun:test";
import { hoisted } from "./helpers/bun-compat";

/**
 * Smoke tests proving the raw-HTML → design-system swaps (className="t-textarea",
 * type="checkbox") kept id/value/placeholder wiring intact. SSR-only (no jsdom in this
 * repo) so only components whose changed field renders without an interaction step are
 * covered here — drawer-gated forms and the multi-step wizards are verified manually.
 *
 * DS `Textarea`/`Label` always ship `text-body-sm` next to `text-content-primary` in the
 * same base className string; tailwind-merge treats both as the same conflict group and
 * silently drops `text-body-sm` regardless of any app-level override. Verified against a
 * running instance (getComputedStyle) — bare `<Textarea>`/`<Label>` render at the
 * inherited 16px, not 14px. The fix is an explicit `className="text-sm"` (a standard
 * Tailwind size utility tailwind-merge does NOT collide with `text-content-primary`),
 * so these tests assert `text-sm` is present, not `text-body-sm`.
 */

function textareaTag(html: string): string {
  const match = html.match(/<textarea[^>]*>/);
  if (!match) throw new Error("no <textarea> found in rendered HTML");
  return match[0];
}

describe("FeedbackForm — Textarea (Masukan) survives DS swap", () => {
  const { useSubmitAnonFeedback, useFeedbackKategoriList } = hoisted(() => ({
    useSubmitAnonFeedback: vi.fn(),
    useFeedbackKategoriList: vi.fn(),
  }));

  vi.mock("@/presentation/hooks/use-anon-feedback", () => ({ useSubmitAnonFeedback }));
  vi.mock("@/presentation/hooks/use-feedback-kategori", () => ({ useFeedbackKategoriList }));

  beforeEach(() => {
    useSubmitAnonFeedback.mockReturnValue({ mutate: vi.fn(), isPending: false });
    useFeedbackKategoriList.mockReturnValue({ data: [] });
  });
  afterEach(() => vi.clearAllMocks());

  it("merender Textarea DS dengan id ks-isi dan font-size text-sm, bukan textarea mentah", async () => {
    const { FeedbackForm } = await import("@/app/(app)/kritik-saran/feedback-form");
    const html = renderToStaticMarkup(createElement(FeedbackForm));
    expect(html).toContain("Tuliskan kritik, saran, atau masukan Anda di sini");
    const tag = textareaTag(html);
    expect(tag).toContain('id="ks-isi"');
    expect(tag).toMatch(/class="[^"]*\btext-sm\b/);
  });
});

describe("AspirasiDiscussion — CommentComposer Textarea survives DS swap", () => {
  const {
    useForumComments,
    useToggleCommentVote,
    useMarkSolution,
    useAddForumComment,
    useToggleThreadVote,
  } = hoisted(() => ({
    useForumComments: vi.fn(),
    useToggleCommentVote: vi.fn(),
    useMarkSolution: vi.fn(),
    useAddForumComment: vi.fn(),
    useToggleThreadVote: vi.fn(),
  }));

  vi.mock("@/presentation/hooks/use-forum", () => ({
    useForumComments,
    useToggleCommentVote,
    useMarkSolution,
    useAddForumComment,
    useToggleThreadVote,
  }));

  beforeEach(() => {
    useForumComments.mockReturnValue({ data: [], isLoading: false });
    useToggleCommentVote.mockReturnValue({ mutate: vi.fn() });
    useMarkSolution.mockReturnValue({ mutate: vi.fn(), isPending: false });
    useAddForumComment.mockReturnValue({ mutateAsync: vi.fn(), isPending: false });
    useToggleThreadVote.mockReturnValue({ mutateAsync: vi.fn(), isPending: false });
  });
  afterEach(() => vi.clearAllMocks());

  it("merender Textarea DS untuk komentar saat canDiscuss=true", async () => {
    const { AspirasiDiscussion } = await import(
      "@/app/(app)/forum/[kode]/aspirasi-discussion"
    );
    const html = renderToStaticMarkup(
      createElement(AspirasiDiscussion, { kode: "ASP-1", canDiscuss: true, canMarkSolution: false }),
    );
    expect(html).toContain("Tulis komentar…");
    expect(textareaTag(html)).toMatch(/class="[^"]*\btext-sm\b/);
  });
});

describe("PartisipasiPanel — filter Checkbox survives DS swap", () => {
  const { useVotingPartisipasi } = hoisted(() => ({ useVotingPartisipasi: vi.fn() }));
  vi.mock("@/presentation/hooks/use-voting", () => ({ useVotingPartisipasi }));

  beforeEach(() => {
    useVotingPartisipasi.mockReturnValue({
      data: { baris: [], totalKategori: 0 },
      isLoading: false,
    });
  });
  afterEach(() => vi.clearAllMocks());

  it("merender Radix Checkbox (button role=checkbox), bukan input type=checkbox mentah yang visible", async () => {
    const { PartisipasiPanel } = await import("@/app/(app)/voting/[id]/partisipasi-panel");
    const html = renderToStaticMarkup(createElement(PartisipasiPanel, { votingId: "v1" }));
    expect(html).toContain("Tampilkan yang belum lengkap saja");
    expect(html).toMatch(/<button[^>]*role="checkbox"/);
    // Radix Checkbox renders a hidden native input for form bubbling — it must stay
    // aria-hidden, not the raw visible checkbox the old markup used.
    const hiddenInput = html.match(/<input type="checkbox"[^>]*>/)?.[0];
    expect(hiddenInput).toBeDefined();
    expect(hiddenInput).toContain('aria-hidden="true"');
  });
});

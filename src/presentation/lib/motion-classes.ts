import { cappedStagger } from "@/presentation/lib/motion";

// CSS motion presets (tw-animate-css + DS tokens) for app-owned components.
// Classes are written out in full so Tailwind can detect them in this file.
// Animations use fill-mode none, so no transform lingers after they finish,
// and the DS global `prefers-reduced-motion` rule cuts them to 0.01ms.

/** T6: tab panel, wizard step, view switch. Fade + 8px rise, 200ms DS ease-out. */
export const REVEAL = "animate-in fade-in-0 slide-in-from-bottom-2 duration-200 ease-out";

/** T7: skeleton → content, late-arriving labels, status flips. Fade only, 200ms. */
export const FADE_IN = "animate-in fade-in-0 duration-200 ease-out";

/** T7: inline validation and alert banners. Fade + 4px drop, 200ms. */
export const ALERT_IN = "animate-in fade-in-0 slide-in-from-top-1 duration-200 ease-out";

/** T5: disclosure body that opens under its trigger (expandable rows). */
export const DISCLOSE_IN = "animate-in fade-in-0 slide-in-from-top-1 duration-200 ease-out";

/** T5/T7: panels that expand in place (attachment preview). */
export const EXPAND_IN = "animate-in fade-in-0 zoom-in-98 duration-200 ease-out";

/** T7: counters and badges that change value (inline-block so the zoom applies). */
export const POP_IN = "inline-block animate-in fade-in-0 zoom-in-90 duration-200 ease-out";

/**
 * T6 daftar: butir masuk bergiliran (fade + naik 8px, 200ms) tanpa runtime Motion.
 * `backwards` menahan butir yang masih menunggu jeda agar tidak tampil lebih dulu; dengan
 * gerak dikurangi, jedanya dihapus supaya daftar langsung tampil.
 * Pasangkan dengan `staggerDelay(index)`.
 */
export const STAGGER_IN = "animate-in fade-in-0 slide-in-from-bottom-2 duration-200 ease-out [animation-fill-mode:backwards] motion-reduce:[animation-delay:0ms]!";

/** Jeda bergiliran untuk `STAGGER_IN`: 40ms per butir, berhenti di butir keenam. */
export function staggerDelay(index: number): { animationDelay: string } {
  return { animationDelay: `${Math.round(cappedStagger(index) * 1000)}ms` };
}

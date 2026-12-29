// Shared Motion variants + transitions, aligned with the BPS design-system
// motion tokens (bps-tokens.css): fast 120ms, base 200ms, slow 320ms and the
// DS ease-out curve. Import from here so all JS-driven motion matches the CSS.
// Reduced motion is handled globally by <MotionConfig reducedMotion="user">.

import type { Variants } from "motion/react";

/** DS `--motion-ease-out`: cubic-bezier(0.16, 1, 0.3, 1). */
export const EASE_OUT = [0.16, 1, 0.3, 1] as const;

/** DS motion durations in seconds. */
export const DURATION = { fast: 0.12, base: 0.2, slow: 0.32 } as const;

/** Motion standard: stagger at most 40ms per item, and only the first 6 items. */
export const STAGGER_STEP = 0.04;
export const STAGGER_MAX_ITEMS = 6;

/** Capped stagger delay (seconds): items past the sixth start with the sixth. */
export function cappedStagger(index: number): number {
  return Math.min(Math.max(index, 0), STAGGER_MAX_ITEMS - 1) * STAGGER_STEP;
}

// Content reveal: fade + 8px rise for page sections, cards and list items.
export const fadeInUp: Variants = {
  initial: { opacity: 0, y: 8 },
  animate: { opacity: 1, y: 0 },
  exit: { opacity: 0, y: 4 },
};

// Container that staggers its children (use with fadeInUp items).
export const staggerContainer: Variants = {
  initial: {},
  animate: {
    transition: {
      delayChildren: cappedStagger,
    },
  },
};

// Transition presets (DS tokens).
export const transitionFast = { duration: DURATION.fast, ease: EASE_OUT } as const;
export const transitionMedium = { duration: DURATION.base, ease: EASE_OUT } as const;

/**
 * Props `motion.*` untuk butir daftar yang masuk bergiliran (fade + naik 8px),
 * dengan jeda 40ms per butir dan berhenti di butir keenam.
 */
export function staggerIn(index: number) {
  return {
    variants: fadeInUp,
    initial: "initial",
    animate: "animate",
    transition: { ...transitionMedium, delay: cappedStagger(index) },
  } as const;
}

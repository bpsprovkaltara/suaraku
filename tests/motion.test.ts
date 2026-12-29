import { describe, expect, test } from "bun:test";
import {
  cappedStagger,
  DURATION,
  EASE_OUT,
  STAGGER_MAX_ITEMS,
  STAGGER_STEP,
  transitionMedium,
} from "@/presentation/lib/motion";
import { STAGGER_IN, staggerDelay } from "@/presentation/lib/motion-classes";

describe("motion tokens", () => {
  test("mengikuti token motion design system", () => {
    expect(EASE_OUT).toEqual([0.16, 1, 0.3, 1]);
    expect(DURATION).toEqual({ fast: 0.12, base: 0.2, slow: 0.32 });
    expect(transitionMedium).toEqual({ duration: 0.2, ease: EASE_OUT });
  });

  test("stagger 40ms per item, dibatasi 6 item", () => {
    expect(cappedStagger(0)).toBe(0);
    expect(cappedStagger(1)).toBeCloseTo(STAGGER_STEP);
    const max = (STAGGER_MAX_ITEMS - 1) * STAGGER_STEP;
    expect(cappedStagger(STAGGER_MAX_ITEMS - 1)).toBeCloseTo(max);
    expect(cappedStagger(24)).toBeCloseTo(max);
    expect(cappedStagger(-3)).toBe(0);
  });
});

describe("STAGGER_IN", () => {
  test("butir daftar masuk bergiliran dengan CSS, jeda dibatasi enam butir", () => {
    expect(STAGGER_IN).toContain("animate-in");
    expect(STAGGER_IN).toContain("[animation-fill-mode:backwards]");
    expect(staggerDelay(0)).toEqual({ animationDelay: "0ms" });
    expect(staggerDelay(2)).toEqual({ animationDelay: "80ms" });
    expect(staggerDelay(40)).toEqual({ animationDelay: `${Math.round((STAGGER_MAX_ITEMS - 1) * STAGGER_STEP * 1000)}ms` });
  });
});

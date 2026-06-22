// Shared Framer Motion variants + transitions.
// Import from here so all motion across the app feels consistent.

import type { Variants } from "motion/react";

// Scrim / overlay — quick fade (160ms, mirrors t-fade)
export const scrimVariants: Variants = {
  initial: { opacity: 0 },
  animate: { opacity: 1 },
  exit: { opacity: 0 },
};

// Drawer panel — slides from the right (240ms, mirrors t-drawer-in)
export const drawerVariants: Variants = {
  initial: { x: "100%" },
  animate: { x: 0 },
  exit: { x: "100%" },
};

// Modal panel — fade + rise + scale (220ms, mirrors t-modal-in)
export const modalVariants: Variants = {
  initial: { opacity: 0, y: 12, scale: 0.98 },
  animate: { opacity: 1, y: 0, scale: 1 },
  exit: { opacity: 0, y: 8, scale: 0.98 },
};

// Content reveal — gentle fade-up for page sections / cards
export const fadeInUp: Variants = {
  initial: { opacity: 0, y: 8 },
  animate: { opacity: 1, y: 0 },
  exit: { opacity: 0, y: 4 },
};

// Container that staggers its children (use with fadeInUp items)
export const staggerContainer: Variants = {
  initial: {},
  animate: {
    transition: {
      staggerChildren: 0.04,
    },
  },
};

// Transition presets
export const transitionFast = { duration: 0.16, ease: "easeOut" } as const;
export const transitionMedium = { duration: 0.22, ease: "easeOut" } as const;
export const transitionDrawer = { duration: 0.24, ease: "easeOut" } as const;

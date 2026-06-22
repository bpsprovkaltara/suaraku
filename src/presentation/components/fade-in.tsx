"use client";

import { motion } from "motion/react";
import { fadeInUp, staggerContainer, transitionMedium } from "@/presentation/lib/motion";

// ─── FadeIn ──────────────────────────────────────────────────────────────────
// Wrap page-level sections or content areas for a gentle mount reveal.

interface FadeInProps {
  children: React.ReactNode;
  className?: string;
  style?: React.CSSProperties;
}

export function FadeIn({ children, className, style }: FadeInProps) {
  return (
    <motion.div
      variants={fadeInUp}
      initial="initial"
      animate="animate"
      exit="exit"
      transition={transitionMedium}
      className={className}
      style={style}
    >
      {children}
    </motion.div>
  );
}

// ─── StaggerList ─────────────────────────────────────────────────────────────
// Wrap a list container. Its direct children should be <StaggerItem>.

interface StaggerListProps {
  children: React.ReactNode;
  className?: string;
  style?: React.CSSProperties;
}

export function StaggerList({ children, className, style }: StaggerListProps) {
  return (
    <motion.div
      variants={staggerContainer}
      initial="initial"
      animate="animate"
      className={className}
      style={style}
    >
      {children}
    </motion.div>
  );
}

// ─── StaggerItem ─────────────────────────────────────────────────────────────
// Wrap each item inside a StaggerList. Renders as a <div> by default.

interface StaggerItemProps {
  children: React.ReactNode;
  className?: string;
  style?: React.CSSProperties;
}

export function StaggerItem({ children, className, style }: StaggerItemProps) {
  return (
    <motion.div
      variants={fadeInUp}
      transition={transitionMedium}
      className={className}
      style={style}
    >
      {children}
    </motion.div>
  );
}

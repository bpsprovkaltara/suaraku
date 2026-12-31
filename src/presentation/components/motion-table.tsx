"use client";

import { motion } from "motion/react";
import { TableBody, TableRow } from "@/presentation/components/ui/table";

/** Isi `Table` design system yang masuk berurutan (staggerContainer + fadeInUp). */
export const MotionTableBody = motion.create(TableBody);
export const MotionTableRow = motion.create(TableRow);

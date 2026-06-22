"use client";

import { SessionProvider } from "next-auth/react";
import { Toaster, TooltipProvider } from "@bpsprovkaltara/design-system";
import { MotionConfig } from "motion/react";

import { QueryProvider } from "@/presentation/providers/query-provider";

export function Providers({ children }: { children: React.ReactNode }) {
  return (
    <SessionProvider>
      <QueryProvider>
        <TooltipProvider>
          <MotionConfig reducedMotion="user">
            {children}
            <Toaster />
          </MotionConfig>
        </TooltipProvider>
      </QueryProvider>
    </SessionProvider>
  );
}

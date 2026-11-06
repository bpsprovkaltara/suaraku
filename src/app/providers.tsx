"use client";

import { SessionProvider } from "next-auth/react";
import { Toaster } from "@/presentation/components/ui/toaster";
import { TooltipProvider } from "@/presentation/components/ui/tooltip";
import { MotionConfig } from "motion/react";

import { QueryProvider } from "@/presentation/providers/query-provider";
import { BreadcrumbDetailProvider } from "@/presentation/providers/breadcrumb-detail-provider";

export function Providers({ children }: { children: React.ReactNode }) {
  return (
    <SessionProvider>
      <QueryProvider>
        <TooltipProvider>
          <MotionConfig reducedMotion="user">
            <BreadcrumbDetailProvider>
              {children}
              <Toaster />
            </BreadcrumbDetailProvider>
          </MotionConfig>
        </TooltipProvider>
      </QueryProvider>
    </SessionProvider>
  );
}

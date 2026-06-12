"use client";

import { SessionProvider } from "next-auth/react";
import { Toaster, TooltipProvider } from "@bpsprovkaltara/design-system";

import { QueryProvider } from "@/presentation/providers/query-provider";

export function Providers({ children }: { children: React.ReactNode }) {
  return (
    <SessionProvider>
      <QueryProvider>
        <TooltipProvider>
          {children}
          <Toaster />
        </TooltipProvider>
      </QueryProvider>
    </SessionProvider>
  );
}

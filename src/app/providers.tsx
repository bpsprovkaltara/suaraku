"use client";

import { SessionProvider } from "next-auth/react";
import { Toaster, TooltipProvider } from "@bpsprovkaltara/design-system";

export function Providers({ children }: { children: React.ReactNode }) {
  return (
    <SessionProvider>
      <TooltipProvider>
        {children}
        <Toaster />
      </TooltipProvider>
    </SessionProvider>
  );
}

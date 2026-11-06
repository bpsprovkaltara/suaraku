"use client";

import { useEffect } from "react";
import { Button } from "@/presentation/components/ui/button";

// Error boundary for the authenticated app shell. Renders inside the (app)
// layout so the sidebar/chrome stays intact while the page content fails.
export default function AppError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    console.error("[app-error]", error.digest ?? "", error);
  }, [error]);

  return (
    <div>
      <div className="t-pagehead">
        <h1>Terjadi kesalahan</h1>
        <p>Halaman ini gagal dimuat. Silakan coba lagi.</p>
      </div>
      <div className="t-empty">
        <Button onClick={reset}>Coba lagi</Button>
      </div>
    </div>
  );
}

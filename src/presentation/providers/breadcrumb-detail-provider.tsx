"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from "react";
import { usePathname } from "next/navigation";

type Detail = { pathname: string; label: string } | null;

const Ctx = createContext<{
  detail: Detail;
  setDetail: (pathname: string, label: string | null) => void;
} | null>(null);

export function BreadcrumbDetailProvider({ children }: { children: ReactNode }) {
  const [detail, setDetailState] = useState<Detail>(null);
  const setDetail = useCallback((pathname: string, label: string | null) => {
    setDetailState((prev) => {
      const next: Detail = label ? { pathname, label } : null;
      if (prev === next) return prev;
      if (prev && next && prev.pathname === next.pathname && prev.label === next.label) return prev;
      if (!prev && !next) return prev;
      return next;
    });
  }, []);
  const value = useMemo(() => ({ detail, setDetail }), [detail, setDetail]);
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useBreadcrumbDetail(): Detail {
  return useContext(Ctx)?.detail ?? null;
}

/** Halaman detail panggil ini buat daftarin judul dinamisnya ke breadcrumb. */
export function useSetBreadcrumbDetail(label: string | null) {
  const setDetail = useContext(Ctx)?.setDetail;
  const pathname = usePathname();
  useEffect(() => {
    setDetail?.(pathname, label);
    return () => setDetail?.(pathname, null);
  }, [setDetail, pathname, label]);
}

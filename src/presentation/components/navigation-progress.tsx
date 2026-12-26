"use client";

import { usePathname, useSearchParams } from "next/navigation";
import { useEffect, useState } from "react";

type ProgressState = "idle" | "loading" | "done";

/** Batas aman bila navigasi tidak pernah selesai (dibatalkan, gagal). */
const LOADING_TIMEOUT_MS = 10_000;
/** Bar penuh lalu memudar (base + base) sebelum kembali diam. */
const DONE_HOLD_MS = 450;

export interface LinkClick {
  button: number;
  modified: boolean;
  href: string | null;
  target: string | null;
  download: boolean;
}

/** Klik kiri biasa pada tautan internal ke rute lain (ditangani navigasi klien). */
export function isClientRouteChange(click: LinkClick, currentHref: string): boolean {
  if (click.button !== 0 || click.modified || click.href === null || click.download) return false;
  if (click.target && click.target !== "_self") return false;
  const current = new URL(currentHref);
  const url = new URL(click.href, current);
  if (url.origin !== current.origin) return false;
  return url.pathname !== current.pathname || url.search !== current.search;
}

function linkClickFrom(event: MouseEvent): LinkClick | null {
  const anchor = event.target instanceof Element ? event.target.closest("a[href]") : null;
  if (!(anchor instanceof HTMLAnchorElement)) return null;
  return {
    button: event.button,
    modified: event.metaKey || event.ctrlKey || event.shiftKey || event.altKey,
    href: anchor.getAttribute("href"),
    target: anchor.getAttribute("target"),
    download: anchor.hasAttribute("download"),
  };
}

/**
 * Umpan balik navigasi (motion standard T6/T7): bar tipis di tepi atas yang
 * berjalan sejak tautan internal diklik sampai rute baru tampil, supaya klik
 * di sidebar tidak terasa diam menunggu payload server. Dekoratif saja
 * (`aria-hidden`); dengan reduced motion bar hanya muncul dan hilang.
 */
export function NavigationProgress() {
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const routeKey = `${pathname}?${searchParams.toString()}`;
  const [state, setState] = useState<ProgressState>("idle");
  const [prevRouteKey, setPrevRouteKey] = useState(routeKey);

  if (prevRouteKey !== routeKey) {
    setPrevRouteKey(routeKey);
    if (state === "loading") setState("done");
  }

  useEffect(() => {
    function onClick(event: MouseEvent) {
      const click = linkClickFrom(event);
      if (click && isClientRouteChange(click, window.location.href)) setState("loading");
    }
    // Fase capture: tetap terlihat walau handler tautan menghentikan propagasi.
    document.addEventListener("click", onClick, { capture: true });
    return () => document.removeEventListener("click", onClick, { capture: true });
  }, []);

  useEffect(() => {
    if (state === "idle") return;
    const timer = window.setTimeout(
      () => setState(state === "loading" ? "done" : "idle"),
      state === "loading" ? LOADING_TIMEOUT_MS : DONE_HOLD_MS,
    );
    return () => window.clearTimeout(timer);
  }, [state]);

  return <div aria-hidden="true" className="t-navprogress" data-state={state} />;
}

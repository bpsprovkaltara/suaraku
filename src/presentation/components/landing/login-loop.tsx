"use client";

import { useState } from "react";

/**
 * Rekaman adegan air 3D untuk komputer yang tidak menjalankannya; hanya dipasang di peramban.
 * Bingkai pertamanya sama dengan `air-0-sedang.webp`, jadi gambar diam di bawahnya berganti tanpa lompatan.
 */
export function LoginLoop() {
  const [playing, setPlaying] = useState(false);
  if (matchMedia("(prefers-reduced-motion: reduce)").matches) return null;
  return (
    <video
      aria-hidden
      autoPlay
      muted
      loop
      playsInline
      disablePictureInPicture
      onPlaying={() => setPlaying(true)}
      className={`pointer-events-none absolute inset-0 size-full object-cover transition-opacity duration-1000 ${playing ? "" : "opacity-0"}`}
    >
      <source src="/landing/air-0-sedang.mp4" type="video/mp4" />
      <source src="/landing/air-0-sedang.webm" type="video/webm" />
    </video>
  );
}

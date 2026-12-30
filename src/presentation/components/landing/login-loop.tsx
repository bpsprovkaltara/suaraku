"use client";

import { useState } from "react";

/**
 * Rekaman adegan air 3D untuk komputer yang tidak menjalankannya; hanya dipasang di peramban.
 * Bingkai pertamanya sama dengan `air-masuk.webp`, jadi gambar diam di bawahnya berganti tanpa lompatan.
 */
export function LoginLoop() {
  const [playing, setPlaying] = useState(false);
  if (matchMedia("(prefers-reduced-motion: reduce)").matches) return null;
  return (
    <video
      autoPlay
      muted
      loop
      playsInline
      disablePictureInPicture
      onPlaying={() => setPlaying(true)}
      className={`login-still transition-opacity duration-1000 ${playing ? "" : "opacity-0"}`}
    >
      <source src="/landing/air-masuk.mp4" type="video/mp4" />
      <source src="/landing/air-masuk.webm" type="video/webm" />
    </video>
  );
}

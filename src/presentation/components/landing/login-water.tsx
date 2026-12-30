"use client";

import { lazy, Suspense } from "react";

import { LoginRipples } from "./login-ripples";
import { useSmoothWebGL } from "./use-webgl";
import type { Pool, Spot } from "./water";

const Water = lazy(() => import("./water"));

/** Air pembuka halaman depan: satu suara di tengah, empat suara lain di sekelilingnya. Letaknya sama dengan gambar diamnya. */
const VOICE: Spot = [0, 8.9];
const OTHERS: Spot[] = [
  [-4.3, 10.6],
  [4.4, 11],
  [-3.4, 7.2],
  [3.5, 7.4],
];
const POOL: Pool = {
  height: 8.6,
  pitch: 52,
  center: [0, 10.4],
  dawn: 0,
  voice: VOICE,
  visible: true,
  quiet: "top",
  below: 0.25,
  sources: [[...VOICE, 0.23], ...OTHERS.map((spot): [number, number, number] => [...spot, 0.03])],
  lights: OTHERS.map((spot): [number, number, number] => [...spot, 0.6]),
};
const NO_DROP = { count: 0, at: VOICE, strength: 0 };
const NO_LABELS: never[] = [];
const ignore = () => {};

/** Air bergerak di atas gambar diamnya, sehingga peramban tanpa WebGL tetap menampilkan airnya. */
export function LoginWater() {
  const ready = useSmoothWebGL();
  return (
    <>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src="/landing/air-0-sedang.webp" alt="" className="absolute inset-0 size-full object-cover" />
      {ready === false && <LoginRipples />}
      <Suspense>{ready && <Water pool={POOL} drop={NO_DROP} labels={NO_LABELS} onUsable={ignore} />}</Suspense>
    </>
  );
}

"use client";

import { lazy, Suspense } from "react";

import { LoginLoop } from "./login-loop";
import { useSmoothWebGL } from "./use-webgl";
import type { Pool, Spot } from "./water";

const Water = lazy(() => import("./water"));

/** Air pembuka halaman depan, dilihat tepat di atas suaranya: satu suara di tengah, empat suara lain di sekelilingnya. */
const VOICE: Spot = [0, 8.9];
const OTHERS: Spot[] = [
  [-4.3, 10.6],
  [4.4, 11],
  [-3.4, 7.2],
  [3.5, 7.4],
];
const POOL: Pool = {
  height: 11.2,
  pitch: 52,
  center: VOICE,
  dawn: 0,
  voice: VOICE,
  visible: true,
  quiet: "top",
  below: 0.3,
  sources: [[...VOICE, 0.23], ...OTHERS.map((spot): [number, number, number] => [...spot, 0.03])],
  lights: OTHERS.map((spot): [number, number, number] => [...spot, 0.6]),
};
const NO_DROP = { count: 0, at: VOICE, strength: 0 };
const NO_LABELS: never[] = [];
const ignore = () => {};

/**
 * Air di belakang seluruh halaman masuk, memudar ke arah formulir (`.login-fade` di `landing.css`).
 * Gambar diamnya tetap tampil di peramban tanpa WebGL atau tanpa skrip.
 */
export function LoginWater() {
  const ready = useSmoothWebGL();
  return (
    <div aria-hidden className="login-scene">
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src="/landing/air-masuk.webp" alt="" className="login-still" />
      {ready === false && <LoginLoop />}
      <div className="login-live">
        <Suspense>{ready && <Water pool={POOL} drop={NO_DROP} labels={NO_LABELS} onUsable={ignore} />}</Suspense>
      </div>
      <div className="login-fade" />
    </div>
  );
}

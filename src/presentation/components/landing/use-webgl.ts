import { useSyncExternalStore } from "react";

let supported: boolean | undefined;
/** Hasilnya disimpan karena tiap pemeriksaan membuat satu konteks WebGL. */
const check = () => {
  try {
    supported ??= Boolean(document.createElement("canvas").getContext("webgl2"));
  } catch {
    supported = false;
  }
  return supported;
};
const subscribe = () => () => {};

/** `undefined` di server, sebelum dukungannya diketahui; terpisah dari `loop.ts` supaya three.js hanya terunduh bersama adegannya. */
export const useWebGL = () => useSyncExternalStore<boolean | undefined>(subscribe, check, () => undefined);

let smooth: boolean | undefined;
const checkSmooth = () => {
  try {
    smooth ??= Boolean(document.createElement("canvas").getContext("webgl2", { failIfMajorPerformanceCaveat: true }));
  } catch {
    smooth = false;
  }
  return smooth;
};

/** Hanya `true` bila WebGL digambar kartu grafis. Tanpa itu prosesor yang menggambar, dan proses masuk ikut melambat; dipakai halaman masuk. */
export const useSmoothWebGL = () => useSyncExternalStore(subscribe, checkSmooth, () => false);

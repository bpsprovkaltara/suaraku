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

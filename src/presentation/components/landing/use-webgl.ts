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

/** Nama perender perangkat lunak: Chrome/Edge (SwiftShader), Linux (llvmpipe, softpipe), Windows (Basic Render). */
const SOFTWARE_RENDERER = /swiftshader|llvmpipe|softpipe|software|basic render/i;

/** Chrome tetap memberi konteks dari SwiftShader meski diminta `failIfMajorPerformanceCaveat`, jadi nama perendernya ikut dibaca. */
const hasGraphicsCard = () => {
  const gl = document.createElement("canvas").getContext("webgl2", { failIfMajorPerformanceCaveat: true });
  if (!gl) return false;
  const info = gl.getExtension("WEBGL_debug_renderer_info");
  return !SOFTWARE_RENDERER.test(String(gl.getParameter(info ? info.UNMASKED_RENDERER_WEBGL : gl.RENDERER)));
};

let smooth: boolean | undefined;
const checkSmooth = () => {
  try {
    smooth ??= hasGraphicsCard();
  } catch {
    smooth = false;
  }
  return smooth;
};

/** Hanya `true` bila WebGL digambar kartu grafis, dan `undefined` di server sebelum hal itu diketahui. Tanpa itu prosesor yang menggambar, dan proses masuk ikut melambat; dipakai halaman masuk. */
export const useSmoothWebGL = () => useSyncExternalStore<boolean | undefined>(subscribe, checkSmooth, () => undefined);

import type { Spot } from "./water";

/** Pandangan kamera ke air. Terpisah dari `water.tsx` supaya gambar diam dapat memakainya tanpa three.js. */
export const FOCAL = 1.25;

export interface Label {
  spot: Spot;
  element: HTMLElement | null;
}
export interface View {
  eye: [x: number, y: number, z: number];
  tilt: [sin: number, cos: number];
}

/** `pitch` dalam derajat; `x` dan `z` adalah titik air di tengah layar. */
export function aim(height: number, pitch: number, x: number, z: number, aspect: number): View {
  const angle = (pitch * Math.PI) / 180;
  // Layar sempit melihat dari lebih tinggi supaya lingkarannya tetap muat.
  const lift = height * Math.max(1, Math.min(1.7, 1.15 / aspect));
  return { eye: [x, lift, z - lift / Math.tan(angle)], tilt: [Math.sin(angle), Math.cos(angle)] };
}

/** Letak satu titik air di layar, dalam piksel dari kiri atas. */
export function locate(spot: Spot, { eye, tilt: [sin, cos] }: View, width: number, height: number): [x: number, y: number] {
  const x = spot[0] - eye[0];
  const y = -eye[1];
  const z = spot[1] - eye[2];
  const scale = (FOCAL / (z * cos - y * sin)) * height;
  return [width / 2 + x * scale, height / 2 - (y * cos + z * sin) * scale];
}

/** Menempatkan tulisan tepat di bawah cahayanya. */
export function pin(labels: Label[], view: View, width: number, height: number) {
  for (const { spot, element } of labels) {
    if (!element) continue;
    const [x, y] = locate(spot, view, width, height);
    element.style.transform = `translate(${x}px, ${y}px) translate(-50%, 0.9rem)`;
  }
}

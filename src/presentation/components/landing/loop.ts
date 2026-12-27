import { WebGLRenderer } from "three";

export interface Loop {
  renderer: WebGLRenderer;
  /** Pengunjung meminta gerak dikurangi: adegan langsung berada di keadaan akhirnya. */
  still: boolean;
  redraw(): void;
  dispose(): void;
}

/** Gerak eksponensial menuju nilai tujuan; tidak bergantung pada laju bingkai. */
export const approach = (from: number, to: number, speed: number, delta: number) => to + (from - to) * Math.exp(-speed * delta);

/** Menggambar hanya selama wadahnya terlihat; dalam mode tanpa gerak hanya setelah ada perubahan. */
export function createLoop(
  container: HTMLElement,
  frame: (time: number, delta: number) => void,
  resize: (width: number, height: number) => void,
  { pixelRatio = 2, antialias = true, onUsable }: { pixelRatio?: number; antialias?: boolean; onUsable?(usable: boolean): void } = {},
): Loop {
  const still = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const renderer = new WebGLRenderer({ antialias });
  let sharpness = Math.min(devicePixelRatio, pixelRatio);
  renderer.setPixelRatio(sharpness);
  renderer.domElement.setAttribute("aria-hidden", "true");
  renderer.domElement.className = "absolute inset-0 size-full";
  container.append(renderer.domElement);

  // Kanvas hanya terlihat setelah berhasil menggambar; selain itu gambar diam di bawahnya yang tampak.
  let usable = true;
  let shown: boolean | undefined;
  const show = (visible: boolean) => {
    if (visible === shown) return;
    shown = visible;
    renderer.domElement.style.visibility = visible ? "" : "hidden";
    onUsable?.(visible);
  };
  renderer.domElement.style.visibility = "hidden";
  renderer.debug.onShaderError = (gl, program) => {
    usable = false;
    console.error("Shader halaman depan gagal:", gl.getProgramInfoLog(program));
  };
  renderer.domElement.addEventListener("webglcontextlost", () => show((usable = false)));
  renderer.domElement.addEventListener("webglcontextrestored", () => {
    usable = true;
    pending = 2;
  });

  let pending = 2;
  let last = performance.now();
  let request = 0;
  let slow = 0;
  const measure = () => {
    renderer.setSize(container.clientWidth, container.clientHeight, false);
    resize(container.clientWidth, container.clientHeight);
    pending = 2;
  };
  const tick = (time: number) => {
    request = requestAnimationFrame(tick);
    if (still && pending-- <= 0) return;
    const delta = Math.min(0.1, (time - last) / 1000);
    last = time;
    // Perangkat yang tertinggal mendapat resolusi lebih rendah, bukan gerak yang patah-patah.
    slow = delta > 0.034 ? slow + 1 : Math.max(0, slow - 1);
    if (!still && slow > 24 && sharpness > 0.5) {
      sharpness = Math.max(0.5, sharpness * 0.75);
      slow = 0;
      renderer.setPixelRatio(sharpness);
      measure();
    }
    frame(still ? 0 : time / 1000, still ? 60 : delta);
    show(usable);
  };
  const sizes = new ResizeObserver(measure);
  sizes.observe(container);
  const visibility = new IntersectionObserver(([entry]) => {
    cancelAnimationFrame(request);
    last = performance.now();
    if (entry.isIntersecting) request = requestAnimationFrame(tick);
  });
  visibility.observe(container);

  return {
    renderer,
    still,
    redraw: () => void (pending = 2),
    dispose() {
      cancelAnimationFrame(request);
      sizes.disconnect();
      visibility.disconnect();
      renderer.dispose();
      renderer.domElement.remove();
    },
  };
}

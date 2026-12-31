"use client";

import { AnimatePresence, LazyMotion, MotionConfig, useReducedMotion, type Transition, type Variants } from "motion/react";
import * as m from "motion/react-m";
import { Fragment, useMemo, type CSSProperties, type ReactNode } from "react";

/** Fitur animasi Motion diunduh terpisah, setelah halaman tampil. */
const loadFeatures = () => import("./motion-features").then((module) => module.default);

/** Kurva halaman depan: cepat di awal, mendarat pelan seperti riak yang mereda, tanpa pantulan. */
export const EASE = [0.2, 0.8, 0.2, 1] as const;
const settle: Transition = { duration: 0.9, ease: EASE };

/**
 * Akar gerak halaman depan. `reducedMotion="user"` mematikan gerak pindah (transform) bagi pengunjung
 * yang meminta gerak dikurangi; teks tetap muncul dengan pudar saja.
 */
export function MotionRoot({ children }: { children: ReactNode }) {
  return (
    <LazyMotion features={loadFeatures} strict>
      <MotionConfig reducedMotion="user" transition={settle}>
        {children}
      </MotionConfig>
    </LazyMotion>
  );
}

/** Geser ke bawah sejauh `px`, sebagai `transform` utuh. */
const turun = (px: number) => `translateY(${px}px)`;

/**
 * Varian gerak halaman depan. Pergeseran ditulis sebagai `transform` utuh, bukan `y`, supaya Motion
 * menjalankannya lewat Web Animations di compositor; `y` dihitung ulang di JavaScript setiap frame.
 * Karena `reducedMotion="user"` hanya menahan kunci posisi seperti `y`, pergeseran di sini dibuat
 * instan sendiri bagi pengunjung yang meminta gerak dikurangi; teks tetap memudar.
 */
export function buatGerak(kurangi: boolean) {
  const geser = (transition: Transition) => ({ ...transition, transform: kurangi ? { duration: 0 } : transition }) as Transition;
  const pendek: Transition = { duration: 0.6, ease: EASE };
  /** Naik pelan dari bawah permukaan sambil memudar masuk. */
  const rise: Variants = { hidden: { opacity: 0, transform: turun(28) }, show: { opacity: 1, transform: "none", transition: geser(settle) } };
  /** Seperti `rise`, dengan jarak lebih pendek untuk butir daftar. */
  const nudge: Variants = { hidden: { opacity: 0, transform: turun(12) }, show: { opacity: 1, transform: "none", transition: geser(pendek) } };
  /** Hanya memudar. */
  const fade: Variants = { hidden: { opacity: 0 }, show: { opacity: 1, transition: { duration: 1.2, ease: EASE } } };
  /** Isi baru pada `Swap`: naik masuk; isi lama memudar keluar ke atas. */
  const swap: Variants = {
    hidden: { opacity: 0, transform: turun(10) },
    show: { opacity: 1, transform: "none", transition: geser({ duration: 0.45, ease: EASE }) },
    gone: { opacity: 0, transform: turun(-10), transition: geser({ duration: 0.2, ease: "easeIn" }) },
  };
  return { rise, nudge, fade, swap };
}

const GERAK = buatGerak(false);
const GERAK_DIKURANGI = buatGerak(true);

/** Varian yang sesuai preferensi gerak pengunjung. */
export function useGerak() {
  const kurangi = useReducedMotion() ?? false;
  return useMemo(() => (kurangi ? GERAK_DIKURANGI : GERAK), [kurangi]);
}

/** Menjalankan anak-anaknya bergiliran. */
export const group = (stagger = 0.1, delay = 0): Variants => ({
  hidden: {},
  show: { transition: { staggerChildren: stagger, delayChildren: delay } },
});
/** Dijalankan sekali ketika bagiannya mulai terlihat. */
export const inView = (amount = 0.3) => ({ initial: "hidden", whileInView: "show", viewport: { once: true, amount } }) as const;

/**
 * Urutan muncul kelas `.enter` di `landing.css`. Layar pertama sengaja memakai CSS, bukan Motion, supaya
 * teksnya terlihat sejak HTML awal dan tidak menunggu skrip.
 */
export const enterStep = (index: number) => ({ "--step": index }) as CSSProperties;

/** Kalimat pembuka yang kata-katanya naik bergiliran; pembaca layar tetap membaca satu kalimat utuh. */
export function Words({ text }: { text: string }) {
  return (
    <>
      <span className="sr-only">{text}</span>
      <span aria-hidden>
        {text.split(" ").map((word, index) => (
          <Fragment key={`${word}-${index}`}>
            {index > 0 && " "}
            <span className="enter inline-block" style={enterStep(index)}>
              {word}
            </span>
          </Fragment>
        ))}
      </span>
    </>
  );
}

/**
 * Isi yang berganti memudar keluar ke atas, isi barunya naik masuk di tempat yang sama.
 * `id` menandai isi mana yang sedang tampil; `block` untuk isi berupa paragraf.
 */
export function Swap({ id, children, block = false }: { id: string | number; children: ReactNode; block?: boolean }) {
  const { swap } = useGerak();
  const Wrap = block ? "div" : "span";
  const Item = block ? m.div : m.span;
  return (
    <Wrap className="grid">
      <AnimatePresence initial={false}>
        <Item key={id} className="block [grid-area:1/1]" variants={swap} initial="hidden" animate="show" exit="gone">
          {children}
        </Item>
      </AnimatePresence>
    </Wrap>
  );
}

"use client";

import { AnimatePresence, LazyMotion, MotionConfig, type Transition, type Variants } from "motion/react";
import * as m from "motion/react-m";
import { Fragment, type ReactNode } from "react";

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

/** Naik pelan dari bawah permukaan sambil memudar masuk. */
export const rise: Variants = { hidden: { opacity: 0, y: 28 }, show: { opacity: 1, y: 0 } };
/** Seperti `rise`, dengan jarak lebih pendek untuk butir daftar. */
export const nudge: Variants = { hidden: { opacity: 0, y: 12 }, show: { opacity: 1, y: 0, transition: { duration: 0.6, ease: EASE } } };
/** Hanya memudar. */
export const fade: Variants = { hidden: { opacity: 0 }, show: { opacity: 1, transition: { duration: 1.2, ease: EASE } } };
/** Menjalankan anak-anaknya bergiliran. */
export const group = (stagger = 0.1, delay = 0): Variants => ({
  hidden: {},
  show: { transition: { staggerChildren: stagger, delayChildren: delay } },
});
/** Dijalankan sekali ketika bagiannya mulai terlihat. */
export const inView = (amount = 0.3) => ({ initial: "hidden", whileInView: "show", viewport: { once: true, amount } }) as const;

/** Kalimat yang kata-katanya naik bergiliran; pembaca layar tetap membaca satu kalimat utuh. */
export function Words({ text }: { text: string }) {
  return (
    <>
      <span className="sr-only">{text}</span>
      <span aria-hidden>
        {text.split(" ").map((word, index) => (
          <Fragment key={`${word}-${index}`}>
            {index > 0 && " "}
            <m.span variants={rise} className="inline-block">
              {word}
            </m.span>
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
  const Wrap = block ? "div" : "span";
  const Item = block ? m.div : m.span;
  return (
    <Wrap className="grid">
      <AnimatePresence initial={false}>
        <Item
          key={id}
          className="block [grid-area:1/1]"
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0, transition: { duration: 0.45, ease: EASE } }}
          exit={{ opacity: 0, y: -10, transition: { duration: 0.2, ease: "easeIn" } }}
        >
          {children}
        </Item>
      </AnimatePresence>
    </Wrap>
  );
}

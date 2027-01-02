"use client";

import Link from "next/link";
import { lazy, Suspense, useEffect, useMemo, useRef, useState, useSyncExternalStore, type FormEvent, type PointerEvent, type ReactNode } from "react";
import { Button } from "@/presentation/components/ui/button";
import { Label } from "@/presentation/components/ui/label";
import { Switch } from "@/presentation/components/ui/switch";
import { cn } from "@/presentation/lib/utils";
import { useWebGL } from "./use-webgl";
import { useStep } from "./use-step";
import Image from "next/image";
import * as m from "motion/react-m";
import type { Pool, Spot } from "./water";
import { aim, pin } from "./view";
import { enterStep, group, inView, MotionRoot, Swap, useGerak, Words } from "./motion";

const Water = lazy(() => import("./water"));

const TRACES = [
  ["Nama", "Pegawai Contoh"],
  ["Perangkat", "Ponsel Android"],
  ["Alamat IP", "10.0.0.12"],
  ["Waktu", "21 Desember, 09.14"],
];
const GUIDES = [
  { title: "Menyambungkan VPN kantor dari rumah", about: "Gangguan TI" },
  { title: "Mengatur ulang kata sandi", about: "Gangguan TI" },
  { title: "Melaporkan kerusakan AC", about: "Sarana & Prasarana" },
  { title: "Meminjam kendaraan dinas", about: "Sarana & Prasarana" },
  { title: "Melengkapi berkas SPPD", about: "Keuangan & SPPD" },
  { title: "Memeriksa status pembayaran perjalanan", about: "Keuangan & SPPD" },
];
/** Letak tulisan dan cahaya. Layar tegak menatanya menurun; tablet mendatar merapatkan kiri dan kanannya. */
function arrange(tall: boolean, slim: boolean) {
  const VOICES: { text: string; spot: Spot }[] = [
    { text: "AC ruang rapat tidak dingin", spot: tall ? [-1.7, 9.4] : [slim ? -4.3 : -5.6, 10.6] },
    { text: "Boleh usul jadwal piket?", spot: tall ? [1.7, 8.9] : [slim ? 4.4 : 5.7, 11] },
    { text: "Wi-Fi lantai dua putus", spot: tall ? [-1.6, 5.6] : [slim ? -3.4 : -4, 7.2] },
    { text: "Kapan SPPD dibayarkan?", spot: tall ? [1.6, 5.3] : [slim ? 3.5 : 4.2, 7.4] },
  ];
  const DESKS: { category: string; desk: string; spot: Spot; ask: string; reply: string }[] = [
    {
      category: "Gangguan TI",
      desk: "IPDS",
      spot: tall ? [-1.4, 11] : [1.3, 13.4],
      ask: "Wi-Fi lantai dua putus sejak pagi.",
      reply: "Titik aksesnya kami ganti siang ini.",
    },
    {
      category: "Sarana & Prasarana",
      desk: "Subbagian Umum",
      spot: tall ? [0, 11.4] : [5.4, 12.2],
      ask: "AC ruang rapat tidak dingin.",
      reply: "Teknisi datang pukul 14.00.",
    },
    {
      category: "Keuangan & SPPD",
      desk: "Subbagian Keuangan",
      spot: tall ? [1.4, 11] : [6, 8],
      ask: "Kapan SPPD saya dibayarkan?",
      reply: "Berkasnya lengkap, sedang diproses.",
    },
  ];
  /** Sisi yang ditempati teks. */
  const aside = tall ? "top" : "left";
  const HERE: Spot = tall ? [0, 7.4] : [0, 8.9];
  /** Penutup: satu suara dikelilingi suara lain di air pagi. */
  const DAWN: Spot = tall ? [0, 19] : [2.5, 17.5];
  const AROUND: Spot[] = tall
    ? [
        [-2.6, 22],
        [2.4, 24],
        [-1.8, 16],
        [2.2, 15],
        [0.4, 29],
      ]
    : [
        [-3.5, 21],
        [8.5, 22],
        [-1.5, 14.6],
        [6.8, 14.4],
        [2, 27],
        [-9, 27],
      ];
  const START: Spot = tall ? [0.9, 8.6] : [2.6, 6.4];
  const TOPICS: { title: string; spot: Spot; votes: number }[] = [
    { title: "Ruang laktasi di kantor", spot: tall ? [-1.6, 11.2] : [-5, 9.6], votes: 11 },
    { title: "Jadwal piket bergilir", spot: tall ? [1.7, 8.6] : [0.2, 6.4], votes: 7 },
    { title: "Kelas berbagi keahlian", spot: tall ? [-1.4, 5.9] : [5.2, 9.8], votes: 14 },
  ];
  /** Cahaya tiap panduan beserta nama pendeknya; urutannya sama dengan GUIDES. */
  const SHELF: { short: string; spot: Spot }[] = (
    [
      ["VPN", 2.4, 13.6],
      ["Kata sandi", 6.3, 14.2],
      ["AC", 4.5, 11],
      ["Kendaraan", 7.1, 10.6],
      ["SPPD", 2.6, 8.7],
      ["Pembayaran", 5.6, 7.9],
    ] as const
  ).map(([short, x, z]) => ({ short, spot: [slim ? 2.9 + (x - 2.4) * 0.62 : x, z] }));
  /** Tempat pesan tanpa nama diterima. */
  const INBOX: Spot = tall ? [0.5, 6.5] : [slim ? 3.1 : 4.2, 10.4];
  return { tall, slim, VOICES, DESKS, aside, HERE, DAWN, AROUND, START, TOPICS, SHELF, INBOX };
}
const SHAPES = { tall: arrange(true, false), slim: arrange(false, true), wide: arrange(false, false) };

const TALL = "(max-aspect-ratio: 4/5)";
const SLIM = "(max-aspect-ratio: 3/2)";
const watchShape = (update: () => void) => {
  const queries = [matchMedia(TALL), matchMedia(SLIM)];
  queries.forEach((query) => query.addEventListener("change", update));
  return () => queries.forEach((query) => query.removeEventListener("change", update));
};
const readShape = () => (matchMedia(TALL).matches ? "tall" : matchMedia(SLIM).matches ? "slim" : "wide");

/** Gambar diam tiap bab, diambil dari adegannya; `2b` adalah bab identitas setelah namanya hilang. */
const STILLS = ["0", "1", "2", "2b", "3", "4", "5"];

/** Tulisan di air menunggu di luar layar sampai letaknya dihitung. */
const OFFSCREEN = { transform: "translateX(-200vw)" };

const cta = "h-14 rounded-full bg-voice px-9 text-lg font-semibold text-night hover:bg-white";
const headline = "text-[clamp(2.6rem,6vw,5.5rem)] leading-[1.02] font-light tracking-[-0.04em]";
const field = "h-14 w-full border-0 border-b border-white/50 bg-transparent text-xl text-white placeholder:text-foam focus-visible:border-voice";

/** Satu bab cerita: judul, kalimat, lalu contohnya naik bergiliran ketika babnya mulai terlihat. */
function Chapter({ title, text, className, children }: { title: ReactNode; text: string; className?: string; children?: ReactNode }) {
  const { rise } = useGerak();
  return (
    <m.section
      data-step
      {...inView(0.15)}
      variants={group(0.12)}
      className={cn("melt mx-auto flex min-h-[135dvh] max-w-[90rem] flex-col px-6 pt-[15dvh] sm:px-10", className)}
    >
      <m.h2 variants={rise} className={cn(headline, "max-w-[13ch]")}>
        {title}
      </m.h2>
      <m.p variants={rise} className="mt-6 mb-9 max-w-[40ch] text-lg leading-relaxed text-foam sm:text-xl sm:leading-relaxed">
        {text}
      </m.p>
      {children && <m.div variants={rise}>{children}</m.div>}
    </m.section>
  );
}

export function LandingPage() {
  const { rise, nudge, fade } = useGerak();
  const shape = useSyncExternalStore<keyof typeof SHAPES>(watchShape, readShape, () => "wide");
  const { tall, slim, VOICES, DESKS, aside, HERE, DAWN, AROUND, START, TOPICS, SHELF, INBOX } = SHAPES[shape];
  /** Airnya berpindah begitu judul bab berikutnya muncul dari bawah, jadi judul itu tidak menimpa contoh milik bab lama. */
  const step = useStep(72);
  /** Tulisan di air hanya tampil selama satu bab memenuhi layar, supaya tidak menimpa teks yang sedang lewat. */
  const settled = useStep(12) === useStep(90);
  const ready = useWebGL();
  const [running, setRunning] = useState<boolean>();
  /** Tanpa WebGL, tiap bab memakai gambar diamnya sendiri; selain itu cukup gambar pembuka selama adegan dimuat. */
  const still = ready === false || running === false;
  const [desk, setDesk] = useState(0);
  const [nameless, setNameless] = useState(false);
  const [supported, setSupported] = useState<number[]>([]);
  const [query, setQuery] = useState("");
  const [message, setMessage] = useState("");
  const [arrived, setArrived] = useState(false);
  const [drop, setDrop] = useState<{ count: number; at: Spot; strength: number }>({ count: 0, at: [0, 0], strength: 0 });
  const marks = useRef<(HTMLElement | null)[]>([]);

  const found = useMemo(() => {
    const words = query.toLowerCase().split(/\s+/).filter(Boolean);
    return GUIDES.map(({ title, about }) => words.every((word) => `${title} ${about}`.toLowerCase().includes(word)));
  }, [query]);
  const pool = useMemo<Pool>(
    () =>
      [
        {
          // Dari atas air, sedikit condong ke depan.
          height: tall ? 9.4 : 8.6,
          pitch: tall ? 56 : 52,
          center: [0, tall ? 9.6 : 10.4],
          dawn: 0,
          voice: HERE,
          visible: true,
          quiet: "top",
          below: tall ? 0 : 0.02,
          sources: [[...HERE, 0.23], ...VOICES.map(({ spot }) => [...spot, 0.03] as const)],
          lights: VOICES.map(({ spot }) => [...spot, 0.6] as const),
        },
        {
          height: 7.5,
          pitch: 33,
          below: tall ? -0.36 : undefined,
          center: tall ? [0, 19] : [1.5, 11],
          dawn: 0.12,
          voice: START,
          visible: true,
          sources: [[...DESKS[desk].spot, 0.11]],
          lights: DESKS.map(({ spot }, index) => [...spot, index === desk ? 1.1 : 0.4] as const),
          courier: [START, DESKS[desk].spot],
          quiet: aside,
        },
        {
          height: tall ? 9 : 8.4,
          pitch: 46,
          center: tall ? [0, 12.4] : [0, 9.6],
          dawn: 0.08,
          voice: INBOX,
          visible: nameless,
          quiet: aside,
          below: -0.3,
          print: { at: tall ? [0, -0.345] : [slim ? 0.35 : 0.42, -0.03], scale: tall ? 0.125 : slim ? 0.29 : 0.36, melted: nameless },
          // Setelah sidik jarinya luruh, yang tersisa hanya pesan yang tiba.
          sources: nameless ? [[...INBOX, 0.23]] : [],
          lights: [],
        },
        {
          height: 9,
          pitch: 40,
          center: [0, 10.8],
          dawn: 0.2,
          voice: [0, 7],
          visible: false,
          quiet: "top",
          sources: TOPICS.map(({ spot }, index) => [...spot, supported.includes(index) ? 0.24 : 0.1] as const),
          lights: TOPICS.map(({ spot }, index) => [...spot, supported.includes(index) ? 1.3 : 0.5] as const),
        },
        {
          // Tiap panduan memancarkan gelombangnya sendiri; pencarian meredupkan yang tidak cocok.
          height: 8,
          pitch: 38,
          center: [0, 11],
          dawn: 0.34,
          // Tidak terlihat; hanya asal lingkaran pembuka babnya, di tengah kumpulan panduan.
          voice: SHELF[2].spot,
          visible: false,
          quiet: aside,
          // Di ponsel daftarnya memenuhi layar, jadi airnya dibiarkan tenang.
          sources: SHELF.map(({ spot }, index) => [...spot, found[index] && !tall ? 0.15 : 0] as const),
          lights: SHELF.map(({ spot }, index) => [...spot, tall ? 0 : found[index] ? 1.2 : 0.12] as const),
        },
        {
          height: 8,
          pitch: 17,
          center: [0, 24],
          dawn: 1,
          voice: DAWN,
          visible: true,
          sources: [[...DAWN, 0.15]],
          lights: AROUND.map((spot) => [...spot, 0.9] as const),
        },
      ][step] as Pool,
    [step, desk, nameless, supported, found, tall, slim, VOICES, DESKS, aside, HERE, DAWN, AROUND, START, TOPICS, SHELF, INBOX],
  );
  const labels = useMemo(
    () =>
      [...VOICES, ...DESKS, ...TOPICS, ...SHELF].map(({ spot }, index) => ({
        spot,
        get element() {
          return marks.current[index] ?? null;
        },
      })),
    [VOICES, DESKS, TOPICS, SHELF],
  );
  useEffect(() => {
    if (running) return;
    const place = () => pin(labels, aim(pool.height, pool.pitch, ...pool.center, innerWidth / innerHeight), innerWidth, innerHeight);
    place();
    addEventListener("resize", place);
    return () => removeEventListener("resize", place);
  }, [running, pool, labels]);
  const current = !still ? "0" : step === 2 && nameless ? "2b" : String(step);
  const ripple = (at: Spot, strength: number) => setDrop((last) => ({ count: last.count + 1, at, strength }));

  const send = (event: FormEvent) => {
    event.preventDefault();
    if (!message.trim()) return;
    ripple(pool.voice, 0.6);
    setMessage("");
    setArrived(true);
  };
  const touch = (event: PointerEvent) => {
    // Hanya sentuhan pada air, bukan pada kontrol.
    if ((event.target as HTMLElement).closest("a, button, input, label")) return;
    const x = (event.clientX / innerWidth - 0.5) * 9;
    ripple([x, pool.center[1] + (0.5 - event.clientY / innerHeight) * 9], 0.35);
  };
  const support = (index: number) => {
    setSupported((all) => (all.includes(index) ? all.filter((item) => item !== index) : [...all, index]));
    ripple(TOPICS[index].spot, 0.4);
  };

  return (
    <MotionRoot>
      <div onPointerDown={touch} className="text-white">
        <div className="fixed inset-0 bg-night">
          {(still ? STILLS : ["0"]).map((name) => (
            <picture key={name}>
              <source media={TALL} srcSet={`/landing/air-${name}-tegak.webp`} />
              <source media={SLIM} srcSet={`/landing/air-${name}-sedang.webp`} />
              <img
                src={`/landing/air-${name}-lebar.webp`}
                alt=""
                className={cn("absolute inset-0 size-full object-cover transition-opacity duration-700", name !== current && "opacity-0")}
              />
            </picture>
          ))}
          <Suspense>{ready && <Water pool={pool} step={step} drop={drop} labels={labels} onUsable={setRunning} />}</Suspense>
        </div>
        <div className="pointer-events-none fixed inset-0 z-10 overflow-clip">
          {VOICES.map(({ text }, index) => (
            <span
              key={text}
              style={OFFSCREEN}
              ref={(element) => void (marks.current[index] = element)}
              aria-hidden
              className={cn(
                "on-water absolute top-0 left-0 w-max max-w-32 text-center text-sm leading-tight transition-opacity duration-700 sm:max-w-none sm:text-base",
                (step || !settled) && "opacity-0",
              )}
            >
              <span className="voice block" style={{ animationDelay: `${index * -2.6}s` }}>
                {text}
              </span>
            </span>
          ))}
          {DESKS.map((item, index) => (
            <span
              key={item.desk}
              style={OFFSCREEN}
              ref={(element) => void (marks.current[VOICES.length + index] = element)}
              aria-hidden={step !== 1}
              // Di ponsel nama bidangnya sudah disebut pada balasan.
              hidden={tall}
              className={cn(
                "on-water absolute top-0 left-0 max-w-28 text-center leading-tight transition-[opacity,color] duration-700 sm:max-w-none sm:text-lg",
                step !== 1 || !settled ? "opacity-0" : index === desk ? "font-semibold text-white" : "text-foam",
              )}
            >
              {item.desk}
            </span>
          ))}
          {SHELF.map(({ short }, index) => (
            <span
              key={short}
              style={OFFSCREEN}
              ref={(element) => void (marks.current[VOICES.length + DESKS.length + TOPICS.length + index] = element)}
              aria-hidden
              hidden={tall}
              className={cn(
                "on-water absolute top-0 left-0 w-max text-lg transition-opacity duration-500",
                step !== 4 || !settled ? "opacity-0" : !found[index] && "opacity-30",
              )}
            >
              {short}
            </span>
          ))}
          {TOPICS.map((topic, index) => {
            const on = supported.includes(index);
            return (
              <button
                key={topic.title}
                type="button"
                style={OFFSCREEN}
                ref={(element) => void (marks.current[VOICES.length + DESKS.length + index] = element)}
                aria-pressed={on}
                inert={step !== 3 || !settled}
                onClick={() => support(index)}
                className={cn(
                  "on-water pointer-events-auto absolute top-0 left-0 flex min-h-11 w-36 cursor-pointer flex-col items-center border-0 bg-transparent p-2 text-base leading-tight text-white transition-opacity duration-700 sm:w-max sm:text-xl",
                  (step !== 3 || !settled) && "pointer-events-none opacity-0",
                  on ? "font-semibold" : "font-normal",
                )}
              >
                {topic.title}
                <span className={cn("mt-1.5 text-sm tabular-nums sm:text-base", on ? "text-voice" : "text-foam")}>
                  {topic.votes + (on ? 1 : 0)} dukungan{on && ", termasuk Anda"}
                </span>
              </button>
            );
          })}
        </div>

        {/* Tidak ikut bergulir, supaya logo dan tombolnya tidak menimpa teks bab. */}
        <header className="enter-fade absolute inset-x-0 top-0 z-20 flex h-20 items-center justify-between px-6 sm:px-10">
          <a href="#awal" aria-label="Suaraku, ke awal halaman">
            <Image src="/suaraku-putih.svg" alt="" width={99} height={48} className="h-12 w-auto" />
          </a>
          <Button asChild variant="ghost" className="h-11 rounded-full px-5 text-base text-white hover:bg-white/15 hover:text-white">
            <Link href="/login">Masuk</Link>
          </Button>
        </header>

        <main className="pointer-events-none relative">
          <section id="awal" data-step className="melt flex min-h-dvh flex-col items-center px-6 pt-[15dvh] text-center">
            <h1 className="max-w-[9ch] text-[clamp(3.25rem,8.6vw,8rem)] leading-[0.95] font-light tracking-[-0.05em] sm:max-w-none">
              <Words text="Suara kecil pun sampai." />
            </h1>
            <p className="mt-6 max-w-[38ch] text-lg leading-relaxed text-foam sm:text-xl">
              <span className="enter block" style={enterStep(4)}>
                Tempat pegawai BPS Kalimantan Utara melapor, bertanya, dan berpendapat.
              </span>
            </p>
            <form onSubmit={send} className="enter pointer-events-auto mt-auto mb-[6dvh] w-full max-w-md" style={enterStep(5)}>
              <Label htmlFor="suara" className="sr-only">
                Tulis sesuatu dan lihat gelombangnya
              </Label>
              <input
                id="suara"
                name="suara"
                autoComplete="off"
                maxLength={60}
                value={message}
                placeholder="Tulis sesuatu di air"
                onChange={(event) => {
                  setMessage(event.target.value);
                  setArrived(false);
                  ripple(pool.voice, 0.25);
                }}
                className={cn(field, "text-center")}
              />
              <p role="status" className="mt-3 mb-0 min-h-6 text-sm text-foam">
                {arrived ? "Sampai. Ini hanya contoh, tidak ada yang dikirim." : "Tekan Enter untuk melepasnya."}
              </p>
            </form>
          </section>

          <Chapter title="Sampai ke bidang yang tepat." text="Pilih kategorinya. Bidang yang menangani langsung menerima dan membalas.">
            <div role="group" aria-label="Contoh kategori tiket" className="pointer-events-auto flex w-fit flex-wrap gap-x-8 gap-y-1">
              {DESKS.map(({ category }, index) => (
                <button
                  key={category}
                  type="button"
                  aria-pressed={index === desk}
                  onClick={() => {
                    setDesk(index);
                    ripple(START, 0.4);
                  }}
                  className={cn(
                    "min-h-11 cursor-pointer border-0 border-b-2 bg-transparent px-0 text-lg transition-colors duration-200 hover:text-white",
                    index === desk ? "border-voice font-semibold text-white" : "border-transparent text-foam",
                  )}
                >
                  {category}
                </button>
              ))}
            </div>
            <div role="status" className="mt-8 max-w-[24ch] text-2xl leading-snug font-light sm:mt-10 sm:text-3xl sm:leading-snug">
              <Swap id={desk} block>
                <p className="m-0">“{DESKS[desk].ask}”</p>
                <p className="mt-4 mb-0 text-voice">{DESKS[desk].reply}</p>
                <p className="mt-2 mb-0 text-base font-normal text-foam">Dibalas {DESKS[desk].desk}</p>
              </Swap>
            </div>
          </Chapter>

          <Chapter
            title={<Swap id={nameless ? "hilang" : "boleh"}>{nameless ? "Namanya hilang. Pesannya sampai." : "Boleh tanpa nama."}</Swap>}
            text="Pada Kritik & Saran, identitas pengirim tidak ikut tersimpan. Pesannya tetap sampai."
          >
            <div className="pointer-events-auto flex w-fit items-center gap-4">
              <Switch
                id="tanpa-nama"
                checked={nameless}
                onCheckedChange={(on) => {
                  setNameless(on);
                }}
                className="data-[state=checked]:bg-voice data-[state=unchecked]:bg-white/35"
              />
              <Label htmlFor="tanpa-nama" className="py-3 text-xl font-normal text-white">
                Kirim tanpa nama
              </Label>
            </div>
            <dl className="mt-8 mb-0 grid max-w-md grid-cols-[auto_minmax(0,1fr)] gap-x-10 gap-y-3 text-lg sm:text-xl">
              {TRACES.map(([name, value], index) => (
                <div key={name} className="contents">
                  <dt className="text-foam">{name}</dt>
                  <dd className="m-0 grid">
                    {[value, index === 3 ? "21 Desember" : "Tidak disimpan"].map((text, kept) => (
                      <span
                        key={text}
                        aria-hidden={Boolean(kept) !== nameless}
                        style={{ transitionDelay: `${index * 90}ms` }}
                        className={cn(
                          "transition-[opacity,filter] duration-500 [grid-area:1/1]",
                          Boolean(kept) !== nameless && "opacity-0 blur-md",
                          kept ? "text-voice" : "text-white",
                        )}
                      >
                        {text}
                      </span>
                    ))}
                  </dd>
                </div>
              ))}
            </dl>
          </Chapter>

          <Chapter
            title="Yang senada saling menguatkan."
            text="Tulis gagasan di Forum Aspirasi. Sentuh salah satu untuk mendukungnya."
            className="items-center text-center [&_h2]:max-w-[17ch]"
          />

          <Chapter title="Kadang jawabannya sudah ada." text="Panduan dari pertanyaan sebelumnya tersimpan di Basis Pengetahuan.">
            <div className="pointer-events-auto w-full max-w-2xl lg:max-w-xl xl:max-w-2xl">
              <Label htmlFor="cari" className="sr-only">
                Cari panduan
              </Label>
              <input
                id="cari"
                type="search"
                autoComplete="off"
                value={query}
                placeholder="Cari, misalnya SPPD"
                onChange={(event) => setQuery(event.target.value)}
                className={field}
              />
              <ul className="mt-5 mb-0 min-h-[19rem] list-none p-0">
                {/* Panduan yang cocok muncul lagi dengan naik pendek setiap kali pencarian berubah. */}
                {GUIDES.map(({ title, about }, index) =>
                  found[index] ? (
                    <m.li
                      key={title}
                      initial="hidden"
                      animate="show"
                      variants={nudge}
                      className="flex items-baseline justify-between gap-x-8 py-2 max-sm:flex-col text-lg sm:text-xl"
                    >
                      {title}
                      <span className="text-base text-foam">{about}</span>
                    </m.li>
                  ) : null,
                )}
                {!found.includes(true) && (
                  <m.li initial="hidden" animate="show" variants={nudge} className="py-2 text-lg text-foam">
                    Belum ada. Kirimkan pertanyaan Anda sebagai tiket.
                  </m.li>
                )}
              </ul>
            </div>
          </Chapter>

          <m.section data-step {...inView(0.4)} variants={group(0.15)} className="flex min-h-dvh flex-col justify-end px-6 sm:px-10">
            <div className="flex flex-wrap items-end justify-between gap-x-12 gap-y-8">
              <h2 className="text-[clamp(2.75rem,8vw,7.5rem)] leading-[0.95] font-light tracking-[-0.05em]">
                <m.span variants={rise} className="block">
                  Kami
                </m.span>{" "}
                <m.span variants={rise} className="block">
                  mendengarkan.
                </m.span>
              </h2>
              <m.div variants={rise} className="pointer-events-auto sm:mb-3">
                <Button asChild className={cta}>
                  <Link href="/login">Masuk ke Suaraku</Link>
                </Button>
              </m.div>
            </div>
            <m.footer variants={fade} className="mt-14 flex w-full flex-wrap justify-between gap-x-8 gap-y-1 pb-8 text-sm text-white">
              <span>BPS Provinsi Kalimantan Utara</span>
              <span>Nama, pesan, dan angka pada halaman ini adalah contoh.</span>
            </m.footer>
          </m.section>
        </main>
      </div>
    </MotionRoot>
  );
}

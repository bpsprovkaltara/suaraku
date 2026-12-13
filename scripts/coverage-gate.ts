/**
 * Gate coverage suaraku (pola menara, ADR 0003 project-rules): lines dan functions saja, karena
 * `bun test --coverage` tidak melaporkan branches maupun statements.
 *
 *   bun scripts/coverage-gate.ts            # jalankan unit + integration + gate
 *
 * Langkah: (1) unit dengan coverage, (2) integration dengan coverage,
 * (3) muat semua berkas dalam cakupan untuk daftar barisnya, (4) gabungkan lcov:
 * hit = jumlah hit kedua lane, penyebut = semua berkas dalam cakupan (berkas
 * yang tak pernah di-import dihitung 0%), (5) bandingkan dengan
 * `scripts/coverage-thresholds.json`. Angka di berkas itu hanya berubah lewat
 * suntingan yang ditinjau; skrip ini tidak menulisnya.
 */
import { readFileSync, rmSync, writeFileSync } from "node:fs";
import path from "node:path";
import { dalamCakupan } from "./coverage-scope";

interface Rekaman {
  da: Map<number, number>;
  /** Bun hanya menulis total fungsi per berkas (FNF/FNH), bukan per fungsi. */
  fnf: number;
  fnh: number;
}
interface Ambang {
  global: { lines: number; functions: number };
  /** Awalan path (mis. `src/core/use-cases/`) -> floor untuk seluruh berkas di bawahnya. */
  areas?: Record<string, { lines: number; functions: number }>;
  files: Record<string, { lines: number; functions: number }>;
}

const ROOT = process.cwd();
const BATAS_MS = Number(process.env.SUARAKU_TEST_TIMEOUT_MS ?? 10 * 60 * 1000);

async function jalankan(perintah: string[]): Promise<number> {
  const proc = Bun.spawn(perintah, { stdio: ["inherit", "inherit", "inherit"], timeout: BATAS_MS, killSignal: "SIGKILL" });
  const kode = await proc.exited;
  return proc.signalCode ? 124 : kode;
}

export function parseLcov(isi: string): Map<string, Rekaman> {
  const hasil = new Map<string, Rekaman>();
  let berkas: string | null = null;
  let rek: Rekaman | null = null;
  for (const baris of isi.split("\n")) {
    if (baris.startsWith("SF:")) {
      berkas = path.relative(ROOT, path.resolve(ROOT, baris.slice(3)));
      rek = { da: new Map(), fnf: 0, fnh: 0 };
    } else if (!rek) {
      continue;
    } else if (baris.startsWith("DA:")) {
      const [n, h] = baris.slice(3).split(",").map(Number);
      rek.da.set(n, (rek.da.get(n) ?? 0) + h);
    } else if (baris.startsWith("FNF:")) {
      rek.fnf = Number(baris.slice(4));
    } else if (baris.startsWith("FNH:")) {
      rek.fnh = Number(baris.slice(4));
    } else if (baris === "end_of_record" && berkas) {
      hasil.set(berkas, rek);
      berkas = null;
      rek = null;
    }
  }
  return hasil;
}

function muat(dir: string): Map<string, Rekaman> {
  return parseLcov(readFileSync(path.join(dir, "lcov.info"), "utf8"));
}

export interface Total {
  lines: [number, number];
  functions: [number, number];
}
const persen = ([c, t]: [number, number]) => (t === 0 ? 100 : (100 * c) / t);

/**
 * Lines: hit dijumlah antar lane. Functions: Bun tidak merinci per fungsi, jadi
 * per berkas dipakai nilai terbesar antar lane (batas bawah gabungan sebenarnya).
 */
export function gabung(
  semua: Map<string, Rekaman>,
  lane: Array<Map<string, Rekaman>>,
): Map<string, Total> {
  const hasil = new Map<string, Total>();
  for (const [berkas, dasar] of semua) {
    if (!dalamCakupan(berkas)) continue;
    const baris = new Map<number, number>([...dasar.da.keys()].map((n) => [n, 0]));
    let fnh = 0;
    for (const l of lane) {
      const r = l.get(berkas);
      if (!r) continue;
      for (const [n, h] of r.da) baris.set(n, (baris.get(n) ?? 0) + h);
      fnh = Math.max(fnh, r.fnh);
    }
    hasil.set(berkas, {
      lines: [[...baris.values()].filter((h) => h > 0).length, baris.size],
      functions: [Math.min(fnh, dasar.fnf), dasar.fnf],
    });
  }
  return hasil;
}

/** Jumlahkan covered/total semua berkas yang path-nya berawalan `prefix`; `null` bila tak ada berkas. */
export function jumlahArea(total: Map<string, Total>, prefix: string): Total | null {
  const hasil: Total = { lines: [0, 0], functions: [0, 0] };
  let ada = false;
  for (const [berkas, v] of total) {
    if (!berkas.startsWith(prefix)) continue;
    ada = true;
    for (const k of ["lines", "functions"] as const) {
      hasil[k][0] += v[k][0];
      hasil[k][1] += v[k][1];
    }
  }
  return ada ? hasil : null;
}

async function main(): Promise<number> {
  rmSync("coverage", { recursive: true, force: true });
  const cov = (dir: string) => ["--coverage", "--coverage-reporter=lcov", `--coverage-dir=coverage/${dir}`];
  const langkah: Array<[string, string[]]> = [
    ["unit", ["bun", "scripts/test.ts", "unit", "--", ...cov("unit")]],
    ["integration", ["bun", "scripts/test.ts", "integration", "--", ...cov("integration")]],
    ["semua", ["bun", "test", "--isolate", ...cov("semua"), "./scripts/coverage-impor-semua.test.ts"]],
  ];
  for (const [nama, perintah] of langkah) {
    const kode = await jalankan(perintah);
    if (kode !== 0) {
      console.error(`[coverage-gate] lane '${nama}' gagal (exit ${kode}); coverage tidak dihitung.`);
      return kode;
    }
  }

  const total = gabung(muat("coverage/semua"), [muat("coverage/unit"), muat("coverage/integration")]);
  const jumlah = (k: "lines" | "functions"): [number, number] => {
    let c = 0;
    let t = 0;
    for (const v of total.values()) {
      c += v[k][0];
      t += v[k][1];
    }
    return [c, t];
  };
  const lines = jumlah("lines");
  const functions = jumlah("functions");
  // Artefak CI (diunggah workflow); bentuknya meniru json-summary agar konsumen lama tetap terbaca.
  const ringkas = ([c, t]: [number, number]) => ({ total: t, covered: c, pct: Number(persen([c, t]).toFixed(2)) });
  writeFileSync(
    "coverage/coverage-summary.json",
    JSON.stringify({
      total: { lines: ringkas(lines), functions: ringkas(functions) },
      ...Object.fromEntries([...total].map(([f, v]) => [f, { lines: ringkas(v.lines), functions: ringkas(v.functions) }])),
    }),
  );
  const ambang = JSON.parse(readFileSync("scripts/coverage-thresholds.json", "utf8")) as Ambang;

  const gagal: string[] = [];
  const periksa = (label: string, nilai: [number, number], min: number) => {
    const p = persen(nilai);
    console.log(`${label.padEnd(44)} ${p.toFixed(2).padStart(6)}%  (${nilai[0]}/${nilai[1]})  floor ${min}`);
    if (p < min) gagal.push(`${label}: ${p.toFixed(2)}% < ${min}%`);
  };
  console.log(`\nBerkas dalam cakupan: ${total.size}`);
  periksa("lines (global)", lines, ambang.global.lines);
  periksa("functions (global)", functions, ambang.global.functions);
  for (const [prefix, min] of Object.entries(ambang.areas ?? {})) {
    const t = jumlahArea(total, prefix);
    if (!t) {
      gagal.push(`${prefix}: tidak ada berkas di laporan coverage`);
      continue;
    }
    periksa(`${prefix} lines`, t.lines, min.lines);
    periksa(`${prefix} functions`, t.functions, min.functions);
  }
  for (const [berkas, min] of Object.entries(ambang.files)) {
    const t = total.get(berkas);
    if (!t) {
      gagal.push(`${berkas}: tidak ada di laporan coverage`);
      continue;
    }
    periksa(`${berkas} lines`, t.lines, min.lines);
    periksa(`${berkas} functions`, t.functions, min.functions);
  }
  if (gagal.length) {
    console.error(`\n[coverage-gate] GAGAL:\n- ${gagal.join("\n- ")}`);
    return 1;
  }
  console.log("\n[coverage-gate] lulus.");
  return 0;
}

if (import.meta.main) process.exit(await main());

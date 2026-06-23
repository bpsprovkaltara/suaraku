/** Bidang BPS Kaltara — sumber: seed.ts (kanonik). color = HSL string. */
export type BidangSeed = {
  slug: string;
  label: string;
  namaLengkap: string;
  color: string;
};

export const BIDANG: BidangSeed[] = [
  { slug: "ipds", label: "IPDS", namaLengkap: "Integrasi Pengolahan & Diseminasi Statistik", color: "214 89% 45%" },
  { slug: "umum", label: "Umum", namaLengkap: "Subbagian Umum", color: "32 95% 44%" },
  { slug: "keuangan", label: "Keuangan", namaLengkap: "Subbagian Keuangan", color: "160 84% 33%" },
  { slug: "kepegawaian", label: "Kepegawaian", namaLengkap: "Subbagian Kepegawaian & Hukum", color: "262 72% 52%" },
  { slug: "layanan", label: "Layanan", namaLengkap: "Pelayanan Statistik Terpadu (PST)", color: "330 72% 50%" },
];

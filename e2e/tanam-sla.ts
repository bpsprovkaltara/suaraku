/**
 * Data uji sintetis untuk screenshot SLA (E2E_SCREENSHOTS=1): tiket kategori
 * "ti" (bidang IPDS, akun uji `admin`) dengan tenggat relatif terhadap waktu
 * sekarang — lewat tenggat, mendekati, aman, dan tertunda. Dipanggil
 * e2e/setup-db.ts sesudah seed; hanya untuk DB E2E lokal.
 */
import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient, Priority, TicketStatus } from "../src/generated/prisma/client";
import { seedRefusalReason } from "../prisma/test-accounts";

const refusal = seedRefusalReason(process.env);
if (refusal) throw new Error(`tanam-sla ditolak: ${refusal}`);

const prisma = new PrismaClient({ adapter: new PrismaPg({ connectionString: process.env.DATABASE_URL! }) });
const JAM = 60 * 60 * 1000;
const now = Date.now();
const at = (jam: number) => new Date(now + jam * JAM);

const kategori = await prisma.kategori.findUniqueOrThrow({ where: { slug: "ti" } });
const admin = await prisma.user.findUniqueOrThrow({ where: { username: "admin" } });
const pelapor = await prisma.user.findUniqueOrThrow({ where: { username: "pegawai" } });

const TIKET = [
  {
    kode: "TKT-UJI-9001", judul: "Server pengolahan tidak bisa diakses", status: TicketStatus.DIPROSES,
    prioritas: Priority.TINGGI, dibuat: -30, tenggat: -6, assignee: true,
    terlampaui: -5,
  },
  {
    kode: "TKT-UJI-9002", judul: "Printer lantai tiga macet terus", status: TicketStatus.BARU,
    prioritas: Priority.SEDANG, dibuat: -22, tenggat: 2, assignee: false,
  },
  {
    kode: "TKT-UJI-9003", judul: "Permintaan akun VPN pegawai baru", status: TicketStatus.DIPROSES,
    prioritas: Priority.RENDAH, dibuat: -1, tenggat: 23, assignee: true,
  },
  {
    kode: "TKT-UJI-9004", judul: "Laptop dinas tidak mengisi daya", status: TicketStatus.TERTUNDA,
    prioritas: Priority.SEDANG, dibuat: -10, tenggat: 14, assignee: true, tertunda: -3,
  },
] as const;

for (const t of TIKET) {
  await prisma.ticket.create({
    data: {
      kode: t.kode,
      judul: t.judul,
      deskripsi: "Data uji sintetis untuk tampilan SLA. Bukan laporan sungguhan.",
      status: t.status,
      prioritas: t.prioritas,
      kategoriId: kategori.id,
      pelaporId: pelapor.id,
      assigneeId: t.assignee ? admin.id : null,
      createdAt: at(t.dibuat),
      tenggatAt: at(t.tenggat),
      tertundaSejak: "tertunda" in t ? at(t.tertunda) : null,
      slaTerlampauiAt: "terlampaui" in t ? at(t.terlampaui) : null,
      events: { create: { tipe: "BUAT", teks: "Tiket dibuat.", userId: pelapor.id, createdAt: at(t.dibuat) } },
    },
  });
}

await prisma.$disconnect();

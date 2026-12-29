import { z } from "zod";

import type {
  IMenaraDirectory,
  MenaraChangePage,
  MenaraPegawaiRecord,
  MenaraSnapshotPage,
} from "@/core/ports/IMenaraDirectory";

// Adapter ke change-log kepegawaian Menara (GET /api/sync/v1/pegawai/*).
// Skema sengaja TIDAK strict: Menara boleh menambah field tanpa mematahkan
// Suaraku, yang hanya memakai field di bawah.

const cursorSchema = z.string().regex(/^\d+$/, "Cursor Menara harus berupa angka.");

// Foto dirender langsung di <img>. Menara sudah memvalidasi HTTPS di hulu;
// diverifikasi lagi di sini karena Suaraku tak boleh mempercayai input lintas sistem.
const fotoSchema = z
  .url()
  .refine((value) => value.startsWith("https://"), "Foto wajib HTTPS")
  .nullable()
  .optional();

const pegawaiSchema = z.object({
  id: z.string().min(1),
  nip: z.string().regex(/^\d{18}$/),
  nipBps: z.string().nullable().optional(),
  namaLengkap: z.string().min(1),
  email: z.email(),
  nomorHp: z.string().nullable().optional(),
  foto: fotoSchema,
  unitKerja: z.object({ id: z.string(), name: z.string() }).optional(),
  status: z.enum(["AKTIF", "CUTI", "PENSIUN", "PINDAH", "NON_AKTIF"]),
  updatedAt: z.iso.datetime(),
  deleted: z.boolean(),
});

const changesEnvelope = z.object({
  success: z.literal(true),
  data: z.array(
    z.object({
      cursor: cursorSchema,
      action: z.enum(["UPSERT", "DELETE"]),
      pegawai: pegawaiSchema,
    }),
  ),
  nextCursor: cursorSchema,
  hasMore: z.boolean(),
});

const snapshotEnvelope = z.object({
  success: z.literal(true),
  data: z.array(pegawaiSchema),
  snapshotCursor: cursorSchema,
  nextAfterId: z.string().nullable(),
  hasMore: z.boolean(),
});

type PegawaiPayload = z.infer<typeof pegawaiSchema>;

/** Kegagalan terklasifikasi. Pesan tak pernah memuat body upstream atau API key. */
export class MenaraClientError extends Error {
  constructor(
    readonly code: string,
    message: string,
    readonly status?: number,
  ) {
    super(message);
    this.name = "MenaraClientError";
  }
}

type Options = {
  baseUrl: string;
  apiKey: string;
  fetcher?: typeof fetch;
  timeoutMs?: number;
  retryDelayMs?: number;
  environment?: string;
};

function toRecord(payload: PegawaiPayload): MenaraPegawaiRecord {
  return {
    menaraPegawaiId: payload.id,
    nip: payload.nip,
    ...(payload.nipBps !== undefined && { nipBps: payload.nipBps }),
    nama: payload.namaLengkap,
    email: payload.email,
    ...(payload.nomorHp !== undefined && { nomorWa: payload.nomorHp }),
    ...(payload.foto !== undefined && { foto: payload.foto }),
    ...(payload.unitKerja !== undefined && { unitKerja: payload.unitKerja.name }),
    status: payload.status,
    updatedAt: payload.updatedAt,
    deleted: payload.deleted,
  };
}

export class MenaraDirectoryClient implements IMenaraDirectory {
  private readonly baseUrl: string;
  private readonly apiKey: string;
  private readonly fetcher: typeof fetch;
  private readonly timeoutMs: number;
  private readonly retryDelayMs: number;

  constructor(options: Options) {
    const url = new URL(options.baseUrl);
    const environment = options.environment ?? process.env.NODE_ENV;
    if (environment === "production" && url.protocol !== "https:") {
      throw new Error("MENARA_BASE_URL wajib memakai HTTPS di production.");
    }
    if (!options.apiKey) throw new Error("MENARA_API_KEY wajib diisi.");
    this.baseUrl = url.toString().replace(/\/+$/, "");
    this.apiKey = options.apiKey;
    this.fetcher = options.fetcher ?? fetch;
    this.timeoutMs = options.timeoutMs ?? 15_000;
    this.retryDelayMs = options.retryDelayMs ?? 250;
  }

  async getChanges(since: string, limit = 500): Promise<MenaraChangePage> {
    cursorSchema.parse(since);
    const envelope = this.parse(
      changesEnvelope,
      await this.request(`/api/sync/v1/pegawai/changes?since=${since}&limit=${limit}`),
    );

    for (const item of envelope.data) {
      if ((item.action === "DELETE") !== item.pegawai.deleted) {
        throw new MenaraClientError("CONTRACT_ERROR", "Action dan tombstone Menara tidak konsisten.");
      }
    }

    const cursors = envelope.data.map((item) => BigInt(item.cursor));
    const sejak = BigInt(since);
    const naikMonoton = cursors.every(
      (cursor, index) => cursor > sejak && (index === 0 || cursor > cursors[index - 1]),
    );
    if (!naikMonoton) {
      throw new MenaraClientError("CURSOR_INTEGRITY_ERROR", "Urutan cursor Menara tidak valid.");
    }

    const berikutnya = BigInt(envelope.nextCursor);
    if (berikutnya < sejak || (envelope.hasMore && berikutnya <= sejak)) {
      throw new MenaraClientError("NO_PAGINATION_PROGRESS", "Cursor Menara tidak membuat progres.");
    }
    if (cursors.length > 0 && cursors[cursors.length - 1] !== berikutnya) {
      throw new MenaraClientError(
        "CURSOR_INTEGRITY_ERROR",
        "Cursor akhir tidak cocok dengan event terakhir.",
      );
    }

    return {
      records: envelope.data.map((item) => toRecord(item.pegawai)),
      nextCursor: envelope.nextCursor,
      hasMore: envelope.hasMore,
    };
  }

  async getSnapshotPage(
    input: { afterId?: string; snapshotCursor?: string; limit?: number } = {},
  ): Promise<MenaraSnapshotPage> {
    // `afterId` kosong WAJIB tetap dikirim, jangan dihapus sebagai parameter sampah.
    // Menara memilih mode paginasi dari KEHADIRAN parameter, bukan nilainya:
    // `keysetMode = searchParams.has("afterId") || searchParams.has("snapshotCursor")`.
    // Halaman pertama belum punya keduanya; tanpa `afterId=""` Menara jatuh ke mode
    // offset (`orderBy: nip`, `nextAfterId: null`) dan guard progres di bawah akan
    // langsung melempar NO_PAGINATION_PROGRESS.
    const query = new URLSearchParams({
      afterId: input.afterId ?? "",
      limit: String(input.limit ?? 500),
    });
    if (input.snapshotCursor) query.set("snapshotCursor", input.snapshotCursor);

    const envelope = this.parse(
      snapshotEnvelope,
      await this.request(`/api/sync/v1/pegawai/snapshot?${query}`),
    );

    if (input.snapshotCursor && envelope.snapshotCursor !== input.snapshotCursor) {
      throw new MenaraClientError("CURSOR_INTEGRITY_ERROR", "Anchor snapshot Menara berubah.");
    }
    if (envelope.hasMore && (!envelope.nextAfterId || envelope.nextAfterId <= (input.afterId ?? ""))) {
      throw new MenaraClientError("NO_PAGINATION_PROGRESS", "Keyset Menara tidak membuat progres.");
    }

    return {
      records: envelope.data.map(toRecord),
      snapshotCursor: envelope.snapshotCursor,
      nextAfterId: envelope.nextAfterId,
      hasMore: envelope.hasMore,
    };
  }

  private async request(path: string): Promise<unknown> {
    for (let attempt = 0; attempt < 3; attempt += 1) {
      try {
        const response = await this.fetcher(`${this.baseUrl}${path}`, {
          headers: { Authorization: `Bearer ${this.apiKey}` },
          signal: AbortSignal.timeout(this.timeoutMs),
        });
        if (!response.ok) {
          const bolehUlang =
            response.status === 408 || response.status === 429 || response.status >= 500;
          if (attempt < 2 && bolehUlang) {
            await this.backoff(attempt);
            continue;
          }
          // Status saja — body upstream sengaja tidak dibaca agar tak bocor.
          throw new MenaraClientError(
            "HTTP_ERROR",
            `Menara merespons HTTP ${response.status}.`,
            response.status,
          );
        }
        return (await response.json()) as unknown;
      } catch (error) {
        if (error instanceof MenaraClientError) throw error;
        if (error instanceof SyntaxError) {
          throw new MenaraClientError("CONTRACT_ERROR", "Respons Menara bukan JSON valid.");
        }
        if (attempt < 2) {
          await this.backoff(attempt);
          continue;
        }
        throw new MenaraClientError("NETWORK_ERROR", "Menara tidak dapat dihubungi.");
      }
    }
    throw new MenaraClientError("NETWORK_ERROR", "Menara tidak dapat dihubungi.");
  }

  private backoff(attempt: number): Promise<void> {
    return new Promise((resolve) => setTimeout(resolve, this.retryDelayMs * 2 ** attempt));
  }

  private parse<T>(schema: z.ZodType<T>, value: unknown): T {
    const hasil = schema.safeParse(value);
    if (!hasil.success) {
      throw new MenaraClientError("CONTRACT_ERROR", "Kontrak respons Menara tidak valid.");
    }
    return hasil.data;
  }
}

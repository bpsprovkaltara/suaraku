import type { Role } from "@/core/entities/enums";
import { ConflictError, IntegrationError, ValidationError, type DomainError } from "@/core/errors";
import type { IMenaraSyncRepository, MenaraSyncConflict } from "@/core/repositories/IMenaraSyncRepository";
import type { IMenaraDirectory, MenaraPegawaiRecord } from "@/core/ports/IMenaraDirectory";
import {
  deriveUsername,
  resolveMenaraAction,
  type MenaraCreateDraft,
  type MenaraProfilePatch,
} from "@/core/use-cases/menara/menara-merge";
import type { CreateUser, CreateUserInput } from "@/core/use-cases/users/CreateUser";
import { generateTempPassword } from "@/core/use-cases/users/generate-password";
import { err, isErr, ok, type Result } from "@/shared-kernel/result";

export type MenaraSyncSummary = {
  mode: "snapshot" | "incremental";
  dryRun: boolean;
  fromCursor: string | null;
  toCursor: string | null;
  pages: number;
  /** Akun baru yang dibuat (atau, pada dry-run, akan dibuat). */
  created: number;
  linked: number;
  updated: number;
  deactivated: number;
  /** Akun yang dulu dinonaktifkan sync dan kini aktif lagi di Menara. */
  reactivated: number;
  unchanged: number;
  /** Pegawai nonaktif/terhapus yang memang tak perlu akun Suaraku. */
  skipped: number;
  /** Kredensial login berubah — pengguna terkait harus diberi tahu. */
  usernameChanged: number;
  /** Menara meminta nonaktif tapi target SUPERADMIN — perlu keputusan manusia. */
  needsReview: number;
  conflicts: MenaraSyncConflict[];
};

/** Akun hasil sync selalu lahir dengan hak akses paling dasar. */
const ROLE_DEFAULT: Role[] = ["PEGAWAI"];
const PANJANG_PASSWORD = 12;

type Tally = Pick<
  MenaraSyncSummary,
  "created" | "linked" | "updated" | "deactivated" | "reactivated" | "unchanged" | "skipped" | "usernameChanged" | "needsReview"
> & {
  conflicts: MenaraSyncConflict[];
  patches: Array<{ userId: string; patch: MenaraProfilePatch }>;
  drafts: Array<{ draft: MenaraCreateDraft; nip: string }>;
  /** Pegawai pada halaman yang belum di-flush. */
  pageIds: string[];
  /** Jumlah `conflicts` yang sudah tersimpan oleh flush sebelumnya. */
  savedConflicts: number;
};

function emptyTally(): Tally {
  return {
    created: 0,
    linked: 0,
    updated: 0,
    deactivated: 0,
    reactivated: 0,
    unchanged: 0,
    skipped: 0,
    usernameChanged: 0,
    needsReview: 0,
    conflicts: [],
    patches: [],
    drafts: [],
    pageIds: [],
    savedConflicts: 0,
  };
}

// Orkestrasi murni: paginasi, agregasi, dan pemanggilan port. Seluruh keputusan
// "apa yang berubah" ada di resolveMenaraAction; seluruh I/O ada di port dan
// use case CreateUser.
export class SyncPegawaiFromMenara {
  constructor(
    private readonly directory: IMenaraDirectory,
    private readonly repo: IMenaraSyncRepository,
    private readonly createUser: {
      execute(input: CreateUserInput, token: string): ReturnType<CreateUser["execute"]>;
    },
    private readonly leaseTtlMs = 60_000,
  ) {}

  async execute(input: {
    mode: "snapshot" | "incremental";
    dryRun?: boolean;
  }): Promise<Result<MenaraSyncSummary, DomainError>> {
    const dryRun = input.dryRun ?? false;
    const run = await this.repo.beginRun(input.mode, this.leaseTtlMs);
    if (!run) return err(new ConflictError("Sinkronisasi Menara sedang berjalan."));

    try {
      const summary =
        input.mode === "incremental"
          ? await this.runIncremental(run.token, run.cursor, dryRun)
          : await this.runSnapshot(run.token, run.cursor, dryRun);
      await this.repo.complete(run.token, {
        cursor: dryRun ? undefined : (summary.toCursor ?? undefined),
        summary,
        recordSuccess: !dryRun,
      });
      return ok(summary);
    } catch (error) {
      await this.repo.fail(run.token, kodeAman(error));
      if (error instanceof ValidationError) return err(error);
      return err(new IntegrationError("Sinkronisasi Menara gagal.", { code: kodeAman(error) }));
    }
  }

  private async runIncremental(
    token: string,
    cursor: string | null,
    dryRun: boolean,
  ): Promise<MenaraSyncSummary> {
    if (cursor === null) {
      throw new ValidationError("Jalankan snapshot awal terlebih dahulu.");
    }
    const tally = emptyTally();
    const { toCursor, pages } = await this.drainChanges(token, cursor, dryRun, tally);
    return this.toSummary("incremental", dryRun, cursor, toCursor, pages, tally);
  }

  private async drainChanges(token: string, cursor: string, dryRun: boolean, tally: Tally) {
    let berjalan = cursor;
    let pages = 0;

    for (;;) {
      const page = await this.directory.getChanges(berjalan);
      pages += 1;
      // Feed perubahan bisa memuat beberapa versi pegawai pada halaman yang sama.
      // Cocokkan versi terakhir dengan data tersimpan sebelum memajukan cursor.
      const latest = new Map(page.records.map((record) => [record.menaraPegawaiId, record]));
      await this.tallyPage([...latest.values()], tally);
      await this.flush(token, tally, dryRun, page.nextCursor);
      await this.repo.renewRun(token, this.leaseTtlMs);
      berjalan = page.nextCursor;
      if (!page.hasMore) break;
    }

    return { toCursor: berjalan, pages };
  }

  private async runSnapshot(
    token: string,
    cursor: string | null,
    dryRun: boolean,
  ): Promise<MenaraSyncSummary> {
    const tally = emptyTally();
    const terlihat: string[] = [];
    let anchor: string | undefined;
    let afterId: string | undefined;
    let pages = 0;

    for (;;) {
      const page = await this.directory.getSnapshotPage({ afterId, snapshotCursor: anchor });
      anchor ??= page.snapshotCursor;
      pages += 1;
      terlihat.push(...page.records.map((r) => r.menaraPegawaiId));
      await this.tallyPage(page.records, tally);
      await this.flush(token, tally, dryRun);
      await this.repo.renewRun(token, this.leaseTtlMs);
      if (!page.hasMore) break;
      afterId = page.nextAfterId ?? undefined;
    }

    // Snapshot sukses tapi nol record berarti upstream bermasalah. Melanjutkan ke
    // reconcile akan menonaktifkan setiap akun tertaut sekaligus.
    if (terlihat.length === 0) {
      throw new ValidationError(
        "Snapshot Menara tidak memuat satu pegawai pun; sinkronisasi dibatalkan.",
      );
    }

    if (!dryRun) {
      tally.deactivated += await this.repo.deactivateLinkedExcept(token, terlihat);

      // Simpan anchor terlebih dahulu sebelum drain changes agar bila drain terputus
      // di tengah, hasil snapshot tidak hilang dan incremental berikutnya langsung
      // menyusul dari cursor terakhir yang berhasil.
      if (anchor !== undefined) {
        await this.repo.advanceCursor(token, anchor);
        await this.repo.renewRun(token, this.leaseTtlMs);
        const drain = await this.drainChanges(token, anchor, false, tally);
        anchor = drain.toCursor;
        pages += drain.pages;
      }
    }

    return this.toSummary("snapshot", dryRun, cursor, anchor ?? cursor, pages, tally);
  }

  private async tallyPage(records: readonly MenaraPegawaiRecord[], tally: Tally): Promise<void> {
    if (records.length === 0) return;
    tally.pageIds.push(...records.map((r) => r.menaraPegawaiId));

    // Username turunan ikut dicari agar tabrakan terdeteksi sebagai konflik,
    // bukan sebagai unique-constraint error di tengah transaksi tulis.
    const usernames = records
      .map((r) => deriveUsername(r.email))
      .filter((u): u is string => u !== null);
    const candidates = await this.repo.findLinkCandidates(records, usernames);

    for (const record of records) {
      const username = deriveUsername(record.email);
      const relevan = candidates.filter(
        (c) =>
          c.menaraPegawaiId === record.menaraPegawaiId ||
          c.nip === record.nip ||
          (username !== null && c.username === username) ||
          c.email === record.email.trim().toLowerCase(),
      );
      const action = resolveMenaraAction(record, relevan);

      switch (action.kind) {
        case "skipped":
          tally.skipped += 1;
          break;
        case "conflict":
          tally.conflicts.push({
            menaraPegawaiId: action.menaraPegawaiId,
            nip: action.nip,
            alasan: action.alasan,
          });
          break;
        case "unchanged":
          tally.unchanged += 1;
          break;
        case "create":
          tally.drafts.push({ draft: action.draft, nip: record.nip });
          break;
        case "link":
        case "update":
          if (action.kind === "link") tally.linked += 1;
          else tally.updated += 1;
          if (action.deactivates) tally.deactivated += 1;
          if (action.reactivates) tally.reactivated += 1;
          if (action.usernameChanged) tally.usernameChanged += 1;
          if (action.blockedDeactivation) {
            tally.needsReview += 1;
            tally.conflicts.push({
              menaraPegawaiId: record.menaraPegawaiId,
              nip: record.nip,
              alasan: "Akun SUPERADMIN tidak dinonaktifkan otomatis; tinjau manual.",
            });
          }
          tally.patches.push({ userId: action.userId, patch: action.patch });
          break;
      }
    }
  }

  /** Tulis apa yang terkumpul dari satu halaman, lalu kosongkan buffer. */
  private async flush(
    token: string,
    tally: Tally,
    dryRun: boolean,
    nextCursor?: string,
  ): Promise<void> {
    if (dryRun) {
      // Pratinjau: hitung saja agar admin melihat dampaknya sebelum menjalankan.
      tally.created += tally.drafts.length;
      tally.patches = [];
      tally.drafts = [];
      tally.pageIds = [];
      return;
    }

    // Simpan akun baru sebelum transaksi patch + cursor agar run berikutnya
    // dapat mengulang halaman yang terputus dan menemukan akun yang sudah dibuat.
    for (const { draft, nip } of tally.drafts) {
      await this.repo.renewRun(token, this.leaseTtlMs);
      // Password acak per akun, tak pernah ditampilkan. Akun diaktifkan lewat
      // alur bulk reset password WhatsApp yang sudah ada.
      const hasil = await this.createUser.execute({
        nama: draft.nama,
        nip: draft.nip,
        nipBps: draft.nipBps,
        username: draft.username,
        password: generateTempPassword(PANJANG_PASSWORD),
        roles: ROLE_DEFAULT,
        unitKerja: draft.unitKerja,
        nomorWa: draft.nomorWa,
        foto: draft.foto,
        mustChangePassword: true,
        menaraPegawaiId: draft.menaraPegawaiId,
        menaraUpdatedAt: draft.menaraUpdatedAt,
        email: draft.email,
      }, token);

      if (isErr(hasil)) {
        // Satu akun gagal dibuat bukan alasan membatalkan seluruh run.
        tally.conflicts.push({
          menaraPegawaiId: draft.menaraPegawaiId,
          nip,
          alasan: hasil.error.message,
        });
        continue;
      }
      tally.created += 1;
    }
    tally.drafts = [];

    await this.repo.applyPatches(token, tally.patches, {
      cursor: nextCursor,
      reviewed: { ids: tally.pageIds, conflicts: tally.conflicts.slice(tally.savedConflicts) },
    });
    tally.patches = [];
    tally.pageIds = [];
    tally.savedConflicts = tally.conflicts.length;
  }

  private toSummary(
    mode: "snapshot" | "incremental",
    dryRun: boolean,
    fromCursor: string | null,
    toCursor: string | null,
    pages: number,
    tally: Tally,
  ): MenaraSyncSummary {
    return {
      mode,
      dryRun,
      fromCursor,
      toCursor,
      pages,
      created: tally.created,
      linked: tally.linked,
      updated: tally.updated,
      deactivated: tally.deactivated,
      reactivated: tally.reactivated,
      unchanged: tally.unchanged,
      skipped: tally.skipped,
      usernameChanged: tally.usernameChanged,
      needsReview: tally.needsReview,
      conflicts: tally.conflicts,
    };
  }
}

/** Kode teknis saja — pesan upstream tak pernah diteruskan ke penyimpanan atau klien. */
function kodeAman(error: unknown): string {
  if (typeof error === "object" && error !== null && "code" in error) {
    return String((error as { code: unknown }).code);
  }
  return "MENARA_SYNC_FAILED";
}

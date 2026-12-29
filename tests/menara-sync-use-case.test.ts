import { describe, expect, it, mock } from "bun:test";

import type { IMenaraSyncRepository } from "@/core/repositories/IMenaraSyncRepository";
import type { IMenaraDirectory, MenaraPegawaiRecord } from "@/core/ports/IMenaraDirectory";
import type { CreateUser } from "@/core/use-cases/users/CreateUser";
import { SyncPegawaiFromMenara } from "@/core/use-cases/menara/SyncPegawaiFromMenara";
import type { MenaraLinkCandidate } from "@/core/use-cases/menara/menara-merge";
import { ConflictError } from "@/core/errors";
import { err, isErr, isOk, ok } from "@/shared-kernel/result";

function record(overrides: Partial<MenaraPegawaiRecord> = {}): MenaraPegawaiRecord {
  return {
    menaraPegawaiId: "m-1",
    nip: "199001012015011001",
    nipBps: "3401",
    nama: "Fachri Lazuardi",
    email: "fachri.lazuardi@bps.go.id",
    nomorWa: "081234567890",
    foto: "https://menara.test/foto/m-1.jpg",
    unitKerja: "BPS Provinsi Kalimantan Utara",
    status: "AKTIF",
    updatedAt: "2026-08-01T00:00:00.000Z",
    deleted: false,
    ...overrides,
  };
}

function candidate(overrides: Partial<MenaraLinkCandidate> = {}): MenaraLinkCandidate {
  return {
    id: "u-1",
    menaraPegawaiId: null,
    nip: "199001012015011001",
    nipBps: null,
    nama: "Fachri",
    username: "fachri.lazuardi",
    unitKerja: null,
    nomorWa: null,
    foto: null,
    aktif: true,
    dinonaktifkanMenara: false,
    isSuperAdmin: false,
    menaraUpdatedAt: null,
    email: null,
    ...overrides,
  };
}

function makeRepo(overrides: Partial<IMenaraSyncRepository> = {}): IMenaraSyncRepository {
  return {
    beginRun: mock().mockResolvedValue({ token: "tok", cursor: "0" }),
    renewRun: mock().mockResolvedValue(undefined),
    findLinkCandidates: mock().mockResolvedValue([]),
    applyPatches: mock().mockResolvedValue(undefined),
    deactivateLinkedExcept: mock().mockResolvedValue(0),
    advanceCursor: mock().mockResolvedValue(undefined),
    complete: mock().mockResolvedValue(undefined),
    fail: mock().mockResolvedValue(undefined),
    readState: mock().mockResolvedValue(null),
    ...overrides,
  };
}

function makeDirectory(overrides: Partial<IMenaraDirectory> = {}): IMenaraDirectory {
  return {
    getChanges: mock()
      .mockImplementation(async (since: string) => ({ records: [], nextCursor: since, hasMore: false })),
    getSnapshotPage: mock()
      .mockResolvedValue({ records: [], snapshotCursor: "0", nextAfterId: null, hasMore: false }),
    ...overrides,
  };
}

function makeCreateUser(execute = mock().mockResolvedValue(ok({ id: "u-baru" }))) {
  return { execute } as unknown as CreateUser & { execute: ReturnType<typeof mock> };
}

describe("SyncPegawaiFromMenara — incremental", () => {
  it("menolak bila cursor awal belum ada", async () => {
    const useCase = new SyncPegawaiFromMenara(
      makeDirectory(),
      makeRepo({ beginRun: mock().mockResolvedValue({ token: "tok", cursor: null }) }),
      makeCreateUser(),
    );
    const hasil = await useCase.execute({ mode: "incremental" });
    expect(isErr(hasil)).toBe(true);
    if (!isErr(hasil)) return;
    expect(hasil.error.code).toBe("VALIDATION");
  });

  it("menolak bila sync lain sedang berjalan", async () => {
    const useCase = new SyncPegawaiFromMenara(
      makeDirectory(),
      makeRepo({ beginRun: mock().mockResolvedValue(null) }),
      makeCreateUser(),
    );
    const hasil = await useCase.execute({ mode: "incremental" });
    expect(isErr(hasil)).toBe(true);
    if (!isErr(hasil)) return;
    expect(hasil.error.code).toBe("CONFLICT");
  });

  it("menerapkan patch dan memajukan cursor secara atomik", async () => {
    const repo = makeRepo({ findLinkCandidates: mock().mockResolvedValue([candidate()]) });
    const directory = makeDirectory({
      getChanges: mock().mockResolvedValue({ records: [record()], nextCursor: "10", hasMore: false }),
    });
    const hasil = await new SyncPegawaiFromMenara(directory, repo, makeCreateUser()).execute({
      mode: "incremental",
    });

    expect(isOk(hasil)).toBe(true);
    if (!isOk(hasil)) return;
    expect(hasil.value.linked).toBe(1);
    expect(repo.applyPatches).toHaveBeenCalledWith("tok", expect.any(Array), {
      cursor: "10",
      reviewed: { ids: ["m-1"], conflicts: [] },
    });
    expect(repo.complete).toHaveBeenCalled();
  });

  it("mengikuti seluruh halaman selama hasMore", async () => {
    const getChanges = mock()
      .mockResolvedValueOnce({ records: [], nextCursor: "10", hasMore: true })
      .mockResolvedValueOnce({ records: [], nextCursor: "20", hasMore: false });
    await new SyncPegawaiFromMenara(makeDirectory({ getChanges }), makeRepo(), makeCreateUser()).execute({
      mode: "incremental",
    });
    expect(getChanges).toHaveBeenCalledTimes(2);
  });

  it("memakai nama terakhir ketika pegawai yang sama muncul dua kali dalam satu halaman", async () => {
    const linked = candidate({ menaraPegawaiId: "m-1", nama: "Nama Asal" });
    const repo = makeRepo({ findLinkCandidates: mock().mockResolvedValue([linked]) });
    const directory = makeDirectory({
      getChanges: mock().mockResolvedValue({
        records: [record({ nama: "Nama Sementara" }), record({ nama: linked.nama })],
        nextCursor: "10",
        hasMore: false,
      }),
    });

    const hasil = await new SyncPegawaiFromMenara(directory, repo, makeCreateUser()).execute({
      mode: "incremental",
    });
    expect(isOk(hasil)).toBe(true);
    const [, patches, options] = (repo.applyPatches as ReturnType<typeof mock>).mock.calls[0];
    expect(patches).toHaveLength(1);
    expect(patches[0].patch).not.toHaveProperty("nama");
    expect(options).toMatchObject({ cursor: "10" });
  });

  it("melewati pegawai yang ditambahkan lalu dihapus dalam satu halaman", async () => {
    const repo = makeRepo();
    const createUser = makeCreateUser();
    const directory = makeDirectory({
      getChanges: mock().mockResolvedValue({
        records: [record(), record({ deleted: true })],
        nextCursor: "10",
        hasMore: false,
      }),
    });

    const hasil = await new SyncPegawaiFromMenara(directory, repo, createUser).execute({
      mode: "incremental",
    });
    expect(isOk(hasil)).toBe(true);
    expect(createUser.execute).not.toHaveBeenCalled();
    expect(repo.applyPatches).toHaveBeenCalledWith("tok", [], expect.objectContaining({ cursor: "10" }));
  });

  it("mencari kandidat memakai username turunan agar tabrakan terlihat", async () => {
    const repo = makeRepo();
    const directory = makeDirectory({
      getChanges: mock().mockResolvedValue({ records: [record()], nextCursor: "10", hasMore: false }),
    });
    await new SyncPegawaiFromMenara(directory, repo, makeCreateUser()).execute({ mode: "incremental" });
    expect(repo.findLinkCandidates).toHaveBeenCalledWith(expect.any(Array), ["fachri.lazuardi"]);
  });

  it("membuat akun untuk pegawai baru dengan role dasar dan wajib ganti password", async () => {
    const createUser = makeCreateUser();
    const directory = makeDirectory({
      getChanges: mock().mockResolvedValue({ records: [record()], nextCursor: "10", hasMore: false }),
    });
    const hasil = await new SyncPegawaiFromMenara(directory, makeRepo(), createUser).execute({
      mode: "incremental",
    });

    expect(isOk(hasil)).toBe(true);
    if (!isOk(hasil)) return;
    expect(hasil.value.created).toBe(1);
    const [input] = createUser.execute.mock.calls[0];
    expect(input).toMatchObject({
      nama: "Fachri Lazuardi",
      username: "fachri.lazuardi",
      nomorWa: "081234567890",
      foto: "https://menara.test/foto/m-1.jpg",
      menaraPegawaiId: "m-1",
      roles: ["PEGAWAI"],
      mustChangePassword: true,
    });
    expect(input.password).toEqual(expect.any(String));
    expect(input.password.length).toBeGreaterThanOrEqual(8);
  });

  it("tidak pernah memakai password yang sama untuk dua akun baru", async () => {
    const createUser = makeCreateUser();
    const directory = makeDirectory({
      getChanges: mock().mockResolvedValue({
        records: [record(), record({ menaraPegawaiId: "m-2", nip: "199001012015011002", email: "budi.santoso@bps.go.id" })],
        nextCursor: "10",
        hasMore: false,
      }),
    });
    await new SyncPegawaiFromMenara(directory, makeRepo(), createUser).execute({ mode: "incremental" });
    const [a, b] = createUser.execute.mock.calls.map(([input]) => input.password);
    expect(a).not.toBe(b);
  });

  it("kegagalan pembuatan satu akun menjadi konflik, bukan menggagalkan run", async () => {
    const createUser = makeCreateUser(
      mock().mockResolvedValue(err(new ConflictError('Username "fachri.lazuardi" sudah dipakai.'))),
    );
    const directory = makeDirectory({
      getChanges: mock().mockResolvedValue({ records: [record()], nextCursor: "10", hasMore: false }),
    });
    const hasil = await new SyncPegawaiFromMenara(directory, makeRepo(), createUser).execute({
      mode: "incremental",
    });

    expect(isOk(hasil)).toBe(true);
    if (!isOk(hasil)) return;
    expect(hasil.value.created).toBe(0);
    expect(hasil.value.conflicts).toHaveLength(1);
  });

  it("menghitung skipped untuk pegawai nonaktif yang belum punya akun", async () => {
    const createUser = makeCreateUser();
    const directory = makeDirectory({
      getChanges: mock()
        .mockResolvedValue({ records: [record({ status: "PENSIUN" })], nextCursor: "10", hasMore: false }),
    });
    const hasil = await new SyncPegawaiFromMenara(directory, makeRepo(), createUser).execute({
      mode: "incremental",
    });

    expect(isOk(hasil)).toBe(true);
    if (!isOk(hasil)) return;
    expect(hasil.value.skipped).toBe(1);
    expect(createUser.execute).not.toHaveBeenCalled();
  });

  it("melaporkan perubahan username secara terpisah", async () => {
    const repo = makeRepo({
      findLinkCandidates: mock().mockResolvedValue([candidate({ username: "fachri.lama" })]),
    });
    const directory = makeDirectory({
      getChanges: mock().mockResolvedValue({ records: [record()], nextCursor: "10", hasMore: false }),
    });
    const hasil = await new SyncPegawaiFromMenara(directory, repo, makeCreateUser()).execute({
      mode: "incremental",
    });
    expect(isOk(hasil)).toBe(true);
    if (!isOk(hasil)) return;
    expect(hasil.value.usernameChanged).toBe(1);
  });

  it("mengumpulkan konflik tanpa menulis baris yang bentrok", async () => {
    const repo = makeRepo({
      findLinkCandidates: mock().mockResolvedValue([candidate({ menaraPegawaiId: "m-lain" })]),
    });
    const directory = makeDirectory({
      getChanges: mock().mockResolvedValue({ records: [record()], nextCursor: "10", hasMore: false }),
    });
    const hasil = await new SyncPegawaiFromMenara(directory, repo, makeCreateUser()).execute({
      mode: "incremental",
    });

    expect(isOk(hasil)).toBe(true);
    if (!isOk(hasil)) return;
    expect(hasil.value.conflicts).toHaveLength(1);
    expect(repo.applyPatches).toHaveBeenCalledWith("tok", [], {
      cursor: "10",
      reviewed: { ids: ["m-1"], conflicts: [expect.objectContaining({ menaraPegawaiId: "m-1" })] },
    });
  });

  it("idempoten: jalan kedua tidak menulis apa pun", async () => {
    const sudahSegar = candidate({
      menaraPegawaiId: "m-1",
      nama: "Fachri Lazuardi",
      nipBps: "3401",
      unitKerja: "BPS Provinsi Kalimantan Utara",
      nomorWa: "081234567890",
      foto: "https://menara.test/foto/m-1.jpg",
      menaraUpdatedAt: new Date("2026-08-01T00:00:00.000Z"),
      email: "fachri.lazuardi@bps.go.id",
    });
    const repo = makeRepo({ findLinkCandidates: mock().mockResolvedValue([sudahSegar]) });
    const directory = makeDirectory({
      getChanges: mock().mockResolvedValue({ records: [record()], nextCursor: "10", hasMore: false }),
    });
    const hasil = await new SyncPegawaiFromMenara(directory, repo, makeCreateUser()).execute({
      mode: "incremental",
    });

    expect(isOk(hasil)).toBe(true);
    if (!isOk(hasil)) return;
    expect(hasil.value.unchanged).toBe(1);
    expect(repo.applyPatches).toHaveBeenCalledWith("tok", [], expect.objectContaining({ cursor: "10" }));
  });

  it("menandai run gagal dan mengembalikan err saat upstream error", async () => {
    const repo = makeRepo();
    const directory = makeDirectory({
      getChanges: mock().mockRejectedValue(Object.assign(new Error("boom"), { code: "NETWORK_ERROR" })),
    });
    const hasil = await new SyncPegawaiFromMenara(directory, repo, makeCreateUser()).execute({
      mode: "incremental",
    });

    expect(isErr(hasil)).toBe(true);
    if (!isErr(hasil)) return;
    expect(hasil.error.code).toBe("INTERNAL");
    expect(repo.fail).toHaveBeenCalledWith("tok", "NETWORK_ERROR");
  });
});

describe("SyncPegawaiFromMenara — snapshot", () => {
  it("dry-run tidak menulis dan tidak membuat akun", async () => {
    const repo = makeRepo();
    const createUser = makeCreateUser();
    const directory = makeDirectory({
      getSnapshotPage: mock()
        .mockResolvedValue({ records: [record()], snapshotCursor: "42", nextAfterId: null, hasMore: false }),
    });
    const hasil = await new SyncPegawaiFromMenara(directory, repo, createUser).execute({
      mode: "snapshot",
      dryRun: true,
    });

    expect(isOk(hasil)).toBe(true);
    if (!isOk(hasil)) return;
    expect(hasil.value.created).toBe(1); // pratinjau: dihitung, tidak dieksekusi
    expect(createUser.execute).not.toHaveBeenCalled();
    expect(repo.applyPatches).not.toHaveBeenCalled();
    expect(repo.deactivateLinkedExcept).not.toHaveBeenCalled();
    expect(repo.complete).toHaveBeenCalledWith("tok", expect.objectContaining({ recordSuccess: false }));
  });

  it("menonaktifkan user tertaut yang hilang dari snapshot", async () => {
    const repo = makeRepo({ deactivateLinkedExcept: mock().mockResolvedValue(3) });
    const directory = makeDirectory({
      getSnapshotPage: mock()
        .mockResolvedValue({ records: [record()], snapshotCursor: "42", nextAfterId: null, hasMore: false }),
    });
    const hasil = await new SyncPegawaiFromMenara(directory, repo, makeCreateUser()).execute({
      mode: "snapshot",
    });

    expect(isOk(hasil)).toBe(true);
    if (!isOk(hasil)) return;
    expect(repo.deactivateLinkedExcept).toHaveBeenCalledWith("tok", ["m-1"]);
    expect(hasil.value.deactivated).toBe(3);
    expect(repo.complete).toHaveBeenCalledWith("tok", expect.objectContaining({ cursor: "42" }));
  });

  it("membatalkan run dan tidak pernah reconcile saat snapshot kosong", async () => {
    const repo = makeRepo();
    const directory = makeDirectory({
      getSnapshotPage: mock()
        .mockResolvedValue({ records: [], snapshotCursor: "42", nextAfterId: null, hasMore: false }),
    });
    const hasil = await new SyncPegawaiFromMenara(directory, repo, makeCreateUser()).execute({
      mode: "snapshot",
    });

    expect(isErr(hasil)).toBe(true);
    if (!isErr(hasil)) return;
    expect(hasil.error.code).toBe("VALIDATION");
    expect(repo.deactivateLinkedExcept).not.toHaveBeenCalled();
    expect(repo.fail).toHaveBeenCalled();
  });

  it("tidak menonaktifkan SUPERADMIN, melaporkannya sebagai butuh tinjauan", async () => {
    const repo = makeRepo({
      findLinkCandidates: mock()
        .mockResolvedValue([candidate({ menaraPegawaiId: "m-1", isSuperAdmin: true })]),
    });
    const directory = makeDirectory({
      getSnapshotPage: mock().mockResolvedValue({
        records: [record({ status: "PENSIUN" })],
        snapshotCursor: "42",
        nextAfterId: null,
        hasMore: false,
      }),
    });
    const hasil = await new SyncPegawaiFromMenara(directory, repo, makeCreateUser()).execute({
      mode: "snapshot",
    });

    expect(isOk(hasil)).toBe(true);
    if (!isOk(hasil)) return;
    expect(hasil.value.needsReview).toBe(1);
    expect(hasil.value.conflicts).toHaveLength(1);
    const [{ patch }] = (repo.applyPatches as ReturnType<typeof mock>).mock.calls[0][1];
    expect(patch.aktif).toBeUndefined();
  });

  it("menjalankan drain changes pasca-snapshot dan memajukan cursor ke akhir drain", async () => {
    const repo = makeRepo();
    const createUser = makeCreateUser();
    const getChanges = mock()
      .mockResolvedValueOnce({
        records: [record({ menaraPegawaiId: "m-2", nip: "199001012015011002", email: "budi.santoso@bps.go.id" })],
        nextCursor: "45",
        hasMore: true,
      })
      .mockResolvedValueOnce({ records: [], nextCursor: "50", hasMore: false });
    const directory = makeDirectory({
      getSnapshotPage: mock()
        .mockResolvedValue({ records: [record()], snapshotCursor: "42", nextAfterId: null, hasMore: false }),
      getChanges,
    });

    const hasil = await new SyncPegawaiFromMenara(directory, repo, createUser).execute({
      mode: "snapshot",
    });

    expect(isOk(hasil)).toBe(true);
    if (!isOk(hasil)) return;
    expect(repo.advanceCursor).toHaveBeenCalledWith("tok", "42");
    expect(getChanges).toHaveBeenNthCalledWith(1, "42");
    expect(getChanges).toHaveBeenNthCalledWith(2, "45");
    expect(repo.applyPatches).toHaveBeenCalledWith("tok", [], expect.objectContaining({ cursor: "45" }));
    expect(repo.applyPatches).toHaveBeenCalledWith("tok", [], expect.objectContaining({ cursor: "50" }));
    expect(hasil.value.created).toBe(2);
    expect(hasil.value.toCursor).toBe("50");
    expect(hasil.value.pages).toBe(3);
    expect(repo.complete).toHaveBeenCalledWith("tok", expect.objectContaining({ cursor: "50" }));
  });

  it("menyimpan anchor sebelum drain agar kegagalan tengah drain tetap menjaga cursor snapshot", async () => {
    const repo = makeRepo();
    const directory = makeDirectory({
      getSnapshotPage: mock()
        .mockResolvedValue({ records: [record()], snapshotCursor: "42", nextAfterId: null, hasMore: false }),
      getChanges: mock()
        .mockRejectedValue(Object.assign(new Error("timeout"), { code: "NETWORK_ERROR" })),
    });

    const hasil = await new SyncPegawaiFromMenara(directory, repo, makeCreateUser()).execute({
      mode: "snapshot",
    });

    expect(isErr(hasil)).toBe(true);
    expect(repo.advanceCursor).toHaveBeenCalledWith("tok", "42");
    expect(repo.fail).toHaveBeenCalledWith("tok", "NETWORK_ERROR");
  });
});

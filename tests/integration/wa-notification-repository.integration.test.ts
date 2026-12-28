/**
 * PrismaWaNotificationRepository terhadap DB uji: baris yang dialamatkan
 * dengan ID Menara tidak menyimpan nomor, dan baris lama bernomor tetap terbaca.
 */
import { beforeAll, describe, expect, it } from "bun:test";
import { testDatabaseUrl } from "../helpers/integration-db";
import type { PrismaWaNotificationRepository } from "@/infrastructure/database/repositories/PrismaWaNotificationRepository";

const url = testDatabaseUrl();

describe("PrismaWaNotificationRepository (DB nyata)", () => {
  let repo: PrismaWaNotificationRepository;

  beforeAll(async () => {
    process.env.DATABASE_URL = url;
    repo = new (await import("@/infrastructure/database/repositories/PrismaWaNotificationRepository")).PrismaWaNotificationRepository();
    const { prisma } = await import("@/infrastructure/database/prisma/client");
    await prisma.user.create({
      data: {
        id: "u-menara",
        nama: "Rina Menara",
        username: "rina.menara",
        passwordHash: "x",
        roles: ["PEGAWAI"],
        menaraPegawaiId: "peg-77",
      },
    });
  });

  it("menyimpan penerima ID Menara tanpa nomor, dengan topik", async () => {
    const created = await repo.create({
      phone: null,
      menaraPegawaiId: "peg-77",
      topic: "Layanan Tiket",
      message: "Tiket diproses",
      idempotencyKey: "suaraku:tiket:t-x:pelapor:DIPROSES",
      recipientUserId: "u-menara",
    });
    const props = (await repo.findById(created.id))!.toJSON();
    expect(props.phone).toBeNull();
    expect(props.menaraPegawaiId).toBe("peg-77");
    expect(props.topic).toBe("Layanan Tiket");

    const [item] = await repo.list({ search: "rina" });
    expect(item).toMatchObject({ id: created.id, phone: null, viaMenara: true, recipientNama: "Rina Menara" });
  });

  it("baris akun lokal bernomor tetap bisa dicari lewat nomor", async () => {
    const created = await repo.create({
      phone: "0812345",
      menaraPegawaiId: null,
      topic: "Akun Suaraku",
      message: "Password direset",
      idempotencyKey: "suaraku:reset:b1:u-lokal",
    });
    const [item] = await repo.list({ search: "0812345" });
    expect(item).toMatchObject({ id: created.id, phone: "0812345", viaMenara: false });
  });
});

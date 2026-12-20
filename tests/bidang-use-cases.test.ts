import { describe, expect, it } from "bun:test";

import { Bidang } from "@/core/entities/Bidang";
import type { CreateBidangDTO, IBidangRepository } from "@/core/repositories/IBidangRepository";
import { CreateBidang } from "@/core/use-cases/bidang/CreateBidang";
import { isErr, isOk } from "@/shared-kernel/result";

class FakeBidangRepo implements Pick<IBidangRepository, "findBySlug" | "create"> {
  bySlug = new Map<string, Bidang>();
  async findBySlug(slug: string) {
    return this.bySlug.get(slug) ?? null;
  }
  async create(data: CreateBidangDTO) {
    const b = Bidang.create({
      id: "b-new",
      slug: data.slug,
      label: data.label,
      namaLengkap: data.namaLengkap,
      color: data.color,
      createdAt: new Date(),
      updatedAt: new Date(),
    });
    this.bySlug.set(b.slug, b);
    return b;
  }
}

describe("CreateBidang", () => {
  it("membuat bidang baru", async () => {
    const repo = new FakeBidangRepo();
    const res = await new CreateBidang(repo as unknown as IBidangRepository).execute({
      slug: "ipds",
      label: "IPDS",
      namaLengkap: "Integrasi Pengolahan dan Diseminasi Statistik",
      color: "214 89% 45%",
    });
    expect(isOk(res)).toBe(true);
  });

  it("slug bentrok → CONFLICT", async () => {
    const repo = new FakeBidangRepo();
    const existing = Bidang.create({
      id: "b-1",
      slug: "ipds",
      label: "IPDS",
      namaLengkap: "Integrasi",
      color: "214 89% 45%",
      createdAt: new Date(),
      updatedAt: new Date(),
    });
    repo.bySlug.set("ipds", existing);
    const res = await new CreateBidang(repo as unknown as IBidangRepository).execute({
      slug: "ipds",
      label: "IPDS",
      namaLengkap: "Integrasi",
      color: "214 89% 45%",
    });
    expect(isErr(res) && res.error.code).toBe("CONFLICT");
  });
});

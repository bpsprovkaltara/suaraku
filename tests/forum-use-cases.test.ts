import { describe, expect, it } from "bun:test";

import type { Actor } from "@/core/auth/Actor";
import { ForumComment } from "@/core/entities/ForumComment";
import type { IAspirasiRepository } from "@/core/repositories/IAspirasiRepository";
import type { IForumRepository } from "@/core/repositories/IForumRepository";
import { AddForumComment } from "@/core/use-cases/forum/AddForumComment";
import { isErr, isOk } from "@/shared-kernel/result";

const actor: Actor = { id: "u-1", role: "PEGAWAI", bidangId: null };

describe("AddForumComment", () => {
  it("komentar kosong → VALIDATION", async () => {
    const res = await new AddForumComment(
      {} as IForumRepository,
      {} as IAspirasiRepository,
    ).execute(actor, "ASP-1", "   ");
    expect(isErr(res) && res.error.code).toBe("VALIDATION");
  });

  it("aspirasi tidak ada → NOT_FOUND", async () => {
    const res = await new AddForumComment(
      {} as IForumRepository,
      { findContextByKode: async () => null } as unknown as IAspirasiRepository,
    ).execute(actor, "ASP-missing", "Ini komentar valid");
    expect(isErr(res) && res.error.code).toBe("NOT_FOUND");
  });

  it("berhasil menambah komentar", async () => {
    const comment = ForumComment.create({
      id: "c-1",
      teks: "Setuju",
      solusi: false,
      aspirasiId: "a-1",
      userId: "u-1",
      createdAt: new Date(),
    });
    const res = await new AddForumComment(
      {
        addComment: async () => comment,
      } as unknown as IForumRepository,
      {
        findContextByKode: async () => ({ id: "a-1", pelaporId: "u-2", createdAt: new Date() }),
      } as unknown as IAspirasiRepository,
    ).execute(actor, "ASP-1", "Setuju");
    expect(isOk(res)).toBe(true);
  });
});

import type { Actor } from "@/core/auth/Actor";
import {
	NotFoundError,
	ValidationError,
	type DomainError,
} from "@/core/errors";
import type { IVotingRepository } from "@/core/repositories/IVotingRepository";
import { votingStatus } from "@/core/use-cases/voting/voting-status";
import { err, ok, type Result } from "@/shared-kernel/result";

/**
 * Mengirim surat suara untuk satu kategori; selalu menggantikan surat suara
 * pemilih sebelumnya di kategori itu.
 *
 * Array kosong TIDAK diperlakukan khusus — ia gagal di pemeriksaan minPilih
 * seperti surat suara kurang lainnya. Konsekuensi yang disengaja: nol baris
 * VotingSuara berarti benar-benar belum memilih, tanpa kecuali. Itulah yang
 * membuat panel partisipasi selalu akurat, karena abstain yang disengaja tidak
 * mungkin menyamar sebagai lupa.
 *
 * Tidak ada larangan memilih diri sendiri — sesuai keputusan produk.
 */
export class CastBallot {
	constructor(
		private readonly repo: IVotingRepository,
		private readonly now: () => Date = () => new Date(),
	) {}

	async execute(
		actor: Actor,
		kategoriId: string,
		kandidatIds: string[],
	): Promise<Result<void, DomainError>> {
		const ctx = await this.repo.findKategoriContext(kategoriId);
		if (!ctx) return err(new NotFoundError("Kategori voting tidak ditemukan."));

		const status = votingStatus(
			ctx.mulaiPada,
			ctx.berakhirPada,
			this.now(),
			ctx.ditutupPaksaPada,
		);
		if (status === "TERJADWAL")
			return err(new ValidationError("Voting belum dibuka."));
		if (status === "SELESAI")
			return err(new ValidationError("Voting sudah ditutup."));

		if (new Set(kandidatIds).size !== kandidatIds.length) {
			return err(
				new ValidationError("Ada kandidat yang dipilih lebih dari sekali."),
			);
		}

		const sah = new Set(ctx.kandidatIds);
		if (kandidatIds.some((id) => !sah.has(id))) {
			return err(
				new ValidationError("Ada kandidat yang bukan milik kategori ini."),
			);
		}

		if (
			kandidatIds.length < ctx.minPilih ||
			kandidatIds.length > ctx.maxPilih
		) {
			return err(new ValidationError(pesanJumlah(ctx.minPilih, ctx.maxPilih)));
		}

		await this.repo.replaceSuara(actor.id, kategoriId, kandidatIds);
		return ok(undefined);
	}
}

function pesanJumlah(min: number, max: number): string {
	if (min === max) return `Pilih tepat ${min} pegawai.`;
	return `Pilih ${min} sampai ${max} pegawai.`;
}

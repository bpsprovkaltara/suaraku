import type { Voting } from "@/core/entities/Voting";
import {
	NotFoundError,
	ValidationError,
	type DomainError,
} from "@/core/errors";
import type {
	IVotingRepository,
	UpdateVotingDTO,
} from "@/core/repositories/IVotingRepository";
import { votingStatus } from "@/core/use-cases/voting/voting-status";
import { err, ok, type Result } from "@/shared-kernel/result";

/**
 * Kunci waktu bertahap. Status adalah turunan waktu, dan waktu bisa diedit —
 * jadi status WAJIB dihitung dari tanggal yang TERSIMPAN, bukan dari tanggal
 * yang sedang diajukan. Kalau tidak, admin bisa melewati seluruh kunci hanya
 * dengan mengirim tanggal yang membuat statusnya tampak TERJADWAL, lalu
 * mengganti kategori dan menghapus semua suara yang sudah masuk lewat cascade.
 */
export class UpdateVoting {
	constructor(
		private readonly repo: IVotingRepository,
		private readonly now: () => Date = () => new Date(),
	) {}

	async execute(
		id: string,
		data: UpdateVotingDTO,
	): Promise<Result<Voting, DomainError>> {
		const voting = await this.repo.findById(id);
		if (!voting) return err(new NotFoundError("Voting tidak ditemukan."));

		const status = votingStatus(
			voting.mulaiPada,
			voting.berakhirPada,
			this.now(),
			voting.ditutupPaksaPada,
		);
		const ubahWaktu =
			data.mulaiPada !== undefined || data.berakhirPada !== undefined;

		if (status === "SELESAI") {
			if (ubahWaktu || data.kategori !== undefined) {
				return err(
					new ValidationError(
						"Voting sudah selesai; hanya judul dan deskripsi yang bisa diubah.",
					),
				);
			}
		}

		if (status === "BERLANGSUNG") {
			if (data.mulaiPada !== undefined) {
				return err(
					new ValidationError(
						"Voting sudah berjalan; waktu mulai tidak bisa diubah.",
					),
				);
			}
			if (data.kategori !== undefined) {
				return err(
					new ValidationError(
						"Voting sudah berjalan; kategori dan kandidat tidak bisa diubah.",
					),
				);
			}
			if (
				data.berakhirPada !== undefined &&
				data.berakhirPada.getTime() <= voting.berakhirPada.getTime()
			) {
				return err(
					new ValidationError(
						"Waktu berakhir hanya bisa diperpanjang, tidak dimajukan.",
					),
				);
			}
		}

		const mulaiPada = data.mulaiPada ?? voting.mulaiPada;
		const berakhirPada = data.berakhirPada ?? voting.berakhirPada;
		if (berakhirPada.getTime() <= mulaiPada.getTime()) {
			return err(
				new ValidationError("Waktu berakhir harus setelah waktu mulai."),
			);
		}

		const { kategori, ...scalar } = data;
		const updated = await this.repo.update(id, scalar);
		if (kategori !== undefined) await this.repo.replaceKategori(id, kategori);

		return ok(updated);
	}
}

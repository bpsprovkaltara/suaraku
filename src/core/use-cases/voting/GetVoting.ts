import { NotFoundError, type DomainError } from "@/core/errors";
import type {
	IVotingRepository,
	VotingDetailDTO,
} from "@/core/repositories/IVotingRepository";
import { err, ok, type Result } from "@/shared-kernel/result";

/**
 * Detail voting untuk satu pemilih. Perolehan suara hanya boleh keluar setelah
 * voting tutup — penyaringannya di sini, satu tempat yang teruji, bukan di UI.
 */
export class GetVoting {
	constructor(private readonly repo: IVotingRepository) {}

	async execute(
		actor: { id: string },
		id: string,
	): Promise<Result<VotingDetailDTO, DomainError>> {
		const detail = await this.repo.findDetail(id, actor.id);
		if (!detail) return err(new NotFoundError("Voting tidak ditemukan."));

		if (detail.status === "SELESAI") return ok(detail);

		// Hasil dan ringkasan partisipasi hanya boleh keluar setelah tutup. Hide
		// partisipasi live selama BERLANGSUNG agar tidak memicu efek ikut-ikutan
		// (bandwagon). Pola yang sama dengan pengelupasan `hasil` di bawah.
		const {
			jumlahPemilih: _jp,
			totalPemilih: _tp,
			...sisa
		} = detail;
		return ok({
			...sisa,
			kategori: sisa.kategori.map(({ hasil: _hasil, ...k }) => k),
		});
	}
}

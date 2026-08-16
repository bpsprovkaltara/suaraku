import type { Voting } from "@/core/entities/Voting";
import { NotFoundError, ValidationError, type DomainError } from "@/core/errors";
import type {
	IVotingRepository,
	SyncKategoriDTO,
	UpdateVotingDTO,
	UpdateVotingKategoriDTO,
} from "@/core/repositories/IVotingRepository";
import { validateKategoriBentuk } from "@/core/use-cases/voting/validate-kategori";
import { err, ok, isErr, type Result } from "@/shared-kernel/result";

/**
 * Semua field kategori (label/deskripsi/min-maks/daftar kandidat) bebas
 * diedit kapan pun, termasuk saat voting sudah berjalan atau selesai
 * (keputusan produk: superadmin butuh mengoreksi kesalahan input meski
 * sudah ada suara masuk). Satu-satunya penjagaan: menghapus kandidat yang
 * SUDAH punya suara — baik lewat pengeditan kategori maupun penghapusan
 * kategori penuh — wajib dikonfirmasi eksplisit lewat
 * `konfirmasiHapusKandidatBersuara`, karena suara kandidat itu ikut
 * terhapus permanen begitu dikonfirmasi.
 */
export class UpdateVoting {
	constructor(private readonly repo: IVotingRepository) {}

	async execute(
		id: string,
		data: UpdateVotingDTO,
	): Promise<Result<Voting, DomainError>> {
		const voting = await this.repo.findById(id);
		if (!voting) return err(new NotFoundError("Voting tidak ditemukan."));

		const mulaiPada = data.mulaiPada ?? voting.mulaiPada;
		const berakhirPada = data.berakhirPada ?? voting.berakhirPada;
		if (berakhirPada.getTime() <= mulaiPada.getTime()) {
			return err(
				new ValidationError("Waktu berakhir harus setelah waktu mulai."),
			);
		}

		if (data.kategori !== undefined) {
			const confirmed = new Set(data.konfirmasiHapusKandidatBersuara ?? []);
			const plan = await this.buildSyncPlan(id, data.kategori, confirmed);
			if (isErr(plan)) return plan;
			await this.repo.syncKategori(id, plan.value);
		}

		const {
			kategori: _kategori,
			konfirmasiHapusKandidatBersuara: _konfirmasi,
			...scalar
		} = data;
		const updated = await this.repo.update(id, scalar);
		return ok(updated);
	}

	private async buildSyncPlan(
		votingId: string,
		payload: UpdateVotingKategoriDTO[],
		confirmed: Set<string>,
	): Promise<Result<SyncKategoriDTO, DomainError>> {
		const existing = await this.repo.listKategoriUntukEdit(votingId);
		const existingById = new Map(existing.map((k) => [k.id, k]));
		const payloadIds = new Set(payload.flatMap((k) => (k.id ? [k.id] : [])));

		const update: SyncKategoriDTO["update"] = [];
		const create: SyncKategoriDTO["create"] = [];
		const deleteIds: string[] = [];

		// Kategori yang tidak lagi disertakan di payload = dihapus penuh.
		// Setiap kandidat bersuara di dalamnya wajib terkonfirmasi.
		for (const k of existing) {
			if (payloadIds.has(k.id)) continue;
			const belumDikonfirmasi = k.kandidat.filter(
				(c) => c.jumlahSuara > 0 && !confirmed.has(c.pegawaiId),
			);
			if (belumDikonfirmasi.length > 0) {
				return err(
					new ValidationError(
						`Kategori "${k.label}" memiliki kandidat bersuara yang belum dikonfirmasi untuk dihapus.`,
					),
				);
			}
			deleteIds.push(k.id);
		}

		for (const item of payload) {
			const bentukErr = validateKategoriBentuk(item);
			if (bentukErr) return err(bentukErr);

			if (!item.id) {
				create.push(item);
				continue;
			}

			const found = existingById.get(item.id);
			if (!found) {
				return err(new ValidationError("Kategori yang diedit tidak ditemukan."));
			}

			const newPegawaiIds = new Set(item.kandidatIds);
			const belumDikonfirmasi = found.kandidat.filter(
				(c) =>
					!newPegawaiIds.has(c.pegawaiId) &&
					c.jumlahSuara > 0 &&
					!confirmed.has(c.pegawaiId),
			);
			if (belumDikonfirmasi.length > 0) {
				return err(
					new ValidationError(
						`Kategori "${found.label}" memiliki kandidat bersuara yang belum dikonfirmasi untuk dihapus.`,
					),
				);
			}

			update.push({ ...item, id: item.id });
		}

		return ok({ update, create, deleteIds });
	}
}

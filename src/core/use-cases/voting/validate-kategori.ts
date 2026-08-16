import { ValidationError } from "@/core/errors";
import type { CreateVotingKategoriDTO } from "@/core/repositories/IVotingRepository";

/**
 * Bentuk kategori yang valid, lepas dari status voting atau apakah kategori
 * itu baru/existing. Dipakai bersama oleh CreateVoting dan UpdateVoting.
 */
export function validateKategoriBentuk(
	k: CreateVotingKategoriDTO,
): ValidationError | null {
	// Kategori berkandidat tunggal membocorkan isi suara lewat panel
	// partisipasi: "sudah memilih di kategori X" = "memilih satu-satunya
	// kandidat". Dua kandidat adalah batas terkecil yang aman.
	if (k.kandidatIds.length < 2) {
		return new ValidationError(
			`Kategori "${k.label}" harus punya minimal 2 kandidat.`,
		);
	}
	if (new Set(k.kandidatIds).size !== k.kandidatIds.length) {
		return new ValidationError(`Kategori "${k.label}" memuat kandidat ganda.`);
	}
	if (k.maxPilih > k.kandidatIds.length) {
		return new ValidationError(
			`Kategori "${k.label}" hanya punya ${k.kandidatIds.length} kandidat, tidak bisa memilih ${k.maxPilih}.`,
		);
	}
	return null;
}

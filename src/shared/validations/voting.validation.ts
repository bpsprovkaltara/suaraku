import { z } from "zod";

const kategoriSchema = z
	.object({
		// Hadir hanya saat update: mengacu kategori existing. Tidak dipakai oleh
		// createVotingSchema (kategori pada create selalu baru).
		id: z.string().min(1).optional(),
		label: z.string().trim().min(1).max(80),
		deskripsi: z.string().trim().max(400).nullish(),
		minPilih: z.number().int().min(1),
		maxPilih: z.number().int().min(1),
		urutan: z.number().int().min(0),
		// Minimal 2: kategori berkandidat tunggal membocorkan isi suara lewat
		// panel partisipasi.
		kandidatIds: z.array(z.string()).min(2),
	})
	.refine((k) => k.maxPilih >= k.minPilih, {
		message: "Jumlah pilihan maksimal tidak boleh kurang dari jumlah minimal.",
		path: ["maxPilih"],
	})
	.refine((k) => new Set(k.kandidatIds).size === k.kandidatIds.length, {
		message: "Ada kandidat yang tercantum lebih dari sekali.",
		path: ["kandidatIds"],
	});

// .partial() tidak tersedia pada hasil .refine(), jadi objek dasarnya dipisah.
const votingBase = z.object({
	judul: z.string().trim().min(3).max(120),
	deskripsi: z.string().trim().max(1000).nullish(),
	mulaiPada: z.coerce.date(),
	berakhirPada: z.coerce.date(),
	kategori: z.array(kategoriSchema).min(1),
});

export const createVotingSchema = votingBase.refine(
	(v) => v.berakhirPada > v.mulaiPada,
	{
		message: "Waktu berakhir harus setelah waktu mulai.",
		path: ["berakhirPada"],
	},
);

export const updateVotingSchema = votingBase
	.partial()
	.extend({
		// pegawaiId kandidat berjumlah suara yang superadmin secara eksplisit
		// setujui dihapus beserta suaranya (lihat UpdateVoting).
		konfirmasiHapusKandidatBersuara: z.array(z.string()).optional(),
	})
	.refine(
		(v) => !v.mulaiPada || !v.berakhirPada || v.berakhirPada > v.mulaiPada,
		{
			message: "Waktu berakhir harus setelah waktu mulai.",
			path: ["berakhirPada"],
		},
	);

// min(1): tidak ada surat suara kosong, karena tidak ada penarikan suara.
// Batas min/max sesungguhnya milik kategori dan ditegakkan di CastBallot.
export const castBallotSchema = z.object({
	kandidatIds: z.array(z.string()).min(1).max(50),
});

export type CreateVotingInput = z.infer<typeof createVotingSchema>;
export type UpdateVotingInput = z.infer<typeof updateVotingSchema>;
export type CastBallotInput = z.infer<typeof castBallotSchema>;

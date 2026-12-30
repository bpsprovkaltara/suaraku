import { Prisma, type Voting as PrismaVoting } from "@/generated/prisma/client";

import { Voting } from "@/core/entities/Voting";
import type {
	CreateVotingDTO,
	CreateVotingKategoriDTO,
	IVotingRepository,
	KandidatDTO,
	PartisipasiView,
	SyncKategoriDTO,
	UpdateVotingDTO,
	VotingDetailDTO,
	VotingKategoriContext,
	VotingKategoriEditDTO,
	VotingRingkasDTO,
	VotingShareSummary,
} from "@/core/repositories/IVotingRepository";
import { votingStatus } from "@/core/use-cases/voting/voting-status";
import { generateShareToken } from "@/infrastructure/database/share-token";
import { prisma } from "@/infrastructure/database/prisma/client";

const kategoriCreateInput = (k: CreateVotingKategoriDTO) => ({
	label: k.label,
	deskripsi: k.deskripsi,
	minPilih: k.minPilih,
	maxPilih: k.maxPilih,
	urutan: k.urutan,
	kandidat: { create: k.kandidatIds.map((pegawaiId) => ({ pegawaiId })) },
});

export class PrismaVotingRepository implements IVotingRepository {
	private toDomain(row: PrismaVoting): Voting {
		return Voting.create({
			id: row.id,
			judul: row.judul,
			deskripsi: row.deskripsi,
			mulaiPada: row.mulaiPada,
			berakhirPada: row.berakhirPada,
			ditutupPaksaPada: row.ditutupPaksaPada,
			shareToken: row.shareToken,
			createdAt: row.createdAt,
			updatedAt: row.updatedAt,
		});
	}

	async create(data: CreateVotingDTO): Promise<Voting> {
		// Token acak pendek berpeluang tabrakan nyaris nol; tetap di-retry bila
		// unique constraint menolak (P2002) agar create tidak gagal permanen.
		const MAX_ATTEMPTS = 5;
		for (let attempt = 0; attempt < MAX_ATTEMPTS; attempt++) {
			try {
				const row = await prisma.voting.create({
					data: {
						judul: data.judul,
						deskripsi: data.deskripsi,
						mulaiPada: data.mulaiPada,
						berakhirPada: data.berakhirPada,
						shareToken: generateShareToken(),
						kategori: { create: data.kategori.map(kategoriCreateInput) },
					},
				});
				return this.toDomain(row);
			} catch (e) {
				if (
					e instanceof Prisma.PrismaClientKnownRequestError &&
					e.code === "P2002" &&
					attempt < MAX_ATTEMPTS - 1
				) {
					continue;
				}
				throw e;
			}
		}
		// Tidak tercapai secara praktis; memenuhi analisis alur kontrol.
		throw new Error("Gagal membuat shareToken unik setelah beberapa percobaan.");
	}

	async findById(id: string): Promise<Voting | null> {
		const row = await prisma.voting.findUnique({ where: { id } });
		return row ? this.toDomain(row) : null;
	}

	async findByShareToken(token: string): Promise<VotingShareSummary | null> {
		const row = await prisma.voting.findUnique({
			where: { shareToken: token },
			select: {
				id: true,
				judul: true,
				deskripsi: true,
				mulaiPada: true,
				berakhirPada: true,
				ditutupPaksaPada: true,
				_count: { select: { kategori: true } },
			},
		});
		if (!row) return null;
		return {
			id: row.id,
			judul: row.judul,
			deskripsi: row.deskripsi,
			mulaiPada: row.mulaiPada,
			berakhirPada: row.berakhirPada,
			ditutupPaksaPada: row.ditutupPaksaPada,
			jumlahKategori: row._count.kategori,
		};
	}

	async list(): Promise<VotingRingkasDTO[]> {
		const now = new Date();
		const rows = await prisma.voting.findMany({
			orderBy: { mulaiPada: "desc" },
			include: { _count: { select: { kategori: true } } },
		});

		// Pratinjau pemenang hanya dihitung untuk voting SELESAI; voting aktif
		// tetap ringan seperti sebelumnya tanpa join kandidat/suara.
		const selesaiIds = rows
			.filter(
				(r) =>
					votingStatus(r.mulaiPada, r.berakhirPada, now, r.ditutupPaksaPada) ===
					"SELESAI",
			)
			.map((r) => r.id);

		const pemenangMap = new Map<
			string,
			Array<{ kategori: string; nama: string }>
		>();
		if (selesaiIds.length > 0) {
			const [kategoriRows, tally] = await Promise.all([
				prisma.votingKategori.findMany({
					where: { votingId: { in: selesaiIds } },
					orderBy: { urutan: "asc" },
					select: {
						id: true,
						label: true,
						votingId: true,
						kandidat: {
							select: { id: true, pegawai: { select: { nama: true } } },
						},
					},
				}),
				prisma.votingSuara.groupBy({
					by: ["kandidatId"],
					where: { kandidat: { kategori: { votingId: { in: selesaiIds } } } },
					_count: { _all: true },
				}),
			]);
			const suaraPer = new Map(tally.map((t) => [t.kandidatId, t._count._all]));

			for (const kat of kategoriRows) {
				const skor = kat.kandidat.map((c) => ({
					nama: c.pegawai.nama,
					suara: suaraPer.get(c.id) ?? 0,
				}));
				const tertinggi = Math.max(0, ...skor.map((s) => s.suara));
				// Lewati kategori tanpa suara — tidak ada pemenang yang ditampilkan.
				if (tertinggi <= 0) continue;
				const juara = skor.filter((s) => s.suara === tertinggi);
				const list = pemenangMap.get(kat.votingId) ?? [];
				list.push({
					kategori: kat.label,
					nama: juara.map((j) => j.nama).join(", "),
				});
				pemenangMap.set(kat.votingId, list);
			}
		}

		return rows.map((r) => {
			const status = votingStatus(
				r.mulaiPada,
				r.berakhirPada,
				now,
				r.ditutupPaksaPada,
			);
			return {
				id: r.id,
				judul: r.judul,
				deskripsi: r.deskripsi,
				mulaiPada: r.mulaiPada.toISOString(),
				berakhirPada: r.berakhirPada.toISOString(),
				shareToken: r.shareToken,
				status,
				jumlahKategori: r._count.kategori,
				pemenang: status === "SELESAI" ? pemenangMap.get(r.id) : undefined,
			};
		});
	}

	async update(
		id: string,
		data: Omit<UpdateVotingDTO, "kategori">,
	): Promise<Voting> {
		const row = await prisma.voting.update({
			where: { id },
			data: {
				judul: data.judul,
				deskripsi: data.deskripsi,
				mulaiPada: data.mulaiPada,
				berakhirPada: data.berakhirPada,
			},
		});
		return this.toDomain(row);
	}

	async forceClose(id: string, at: Date = new Date()): Promise<Voting> {
		const row = await prisma.voting.update({
			where: { id },
			data: { ditutupPaksaPada: at },
		});
		return this.toDomain(row);
	}

	async listKategoriUntukEdit(
		votingId: string,
	): Promise<VotingKategoriEditDTO[]> {
		const rows = await prisma.votingKategori.findMany({
			where: { votingId },
			orderBy: { urutan: "asc" },
			select: {
				id: true,
				label: true,
				deskripsi: true,
				minPilih: true,
				maxPilih: true,
				urutan: true,
				kandidat: {
					select: { pegawaiId: true, _count: { select: { suara: true } } },
				},
			},
		});
		return rows.map((r) => ({
			id: r.id,
			label: r.label,
			deskripsi: r.deskripsi,
			minPilih: r.minPilih,
			maxPilih: r.maxPilih,
			urutan: r.urutan,
			kandidat: r.kandidat.map((k) => ({
				pegawaiId: k.pegawaiId,
				jumlahSuara: k._count.suara,
			})),
		}));
	}

	async syncKategori(votingId: string, dto: SyncKategoriDTO): Promise<void> {
		await prisma.$transaction(async (tx) => {
			if (dto.deleteIds.length > 0) {
				await tx.votingKategori.deleteMany({
					where: { id: { in: dto.deleteIds }, votingId },
				});
			}
			for (const item of dto.update) {
				await tx.votingKategori.update({
					where: { id: item.id },
					data: {
						label: item.label,
						deskripsi: item.deskripsi,
						minPilih: item.minPilih,
						maxPilih: item.maxPilih,
						urutan: item.urutan,
					},
				});

				// Diff, bukan hapus-lalu-buat-ulang semuanya: kandidat yang tetap
				// ada wajib dipertahankan apa adanya, supaya baris VotingSuara
				// miliknya (cascade ke VotingKandidat) tidak ikut terhapus.
				const existingKandidat = await tx.votingKandidat.findMany({
					where: { kategoriId: item.id },
					select: { id: true, pegawaiId: true },
				});
				const existingPegawaiIds = new Set(
					existingKandidat.map((k) => k.pegawaiId),
				);
				const newPegawaiIds = new Set(item.kandidatIds);

				const toRemoveIds = existingKandidat
					.filter((k) => !newPegawaiIds.has(k.pegawaiId))
					.map((k) => k.id);
				const toAdd = item.kandidatIds.filter(
					(pegawaiId) => !existingPegawaiIds.has(pegawaiId),
				);

				if (toRemoveIds.length > 0) {
					await tx.votingKandidat.deleteMany({
						where: { id: { in: toRemoveIds } },
					});
				}
				if (toAdd.length > 0) {
					await tx.votingKandidat.createMany({
						data: toAdd.map((pegawaiId) => ({
							kategoriId: item.id,
							pegawaiId,
						})),
					});
				}
			}
			if (dto.create.length > 0) {
				await tx.voting.update({
					where: { id: votingId },
					data: { kategori: { create: dto.create.map(kategoriCreateInput) } },
				});
			}
		});
	}

	async delete(id: string): Promise<void> {
		await prisma.voting.delete({ where: { id } });
	}

	async findKategoriContext(
		kategoriId: string,
	): Promise<VotingKategoriContext | null> {
		const row = await prisma.votingKategori.findUnique({
			where: { id: kategoriId },
			select: {
				id: true,
				votingId: true,
				minPilih: true,
				maxPilih: true,
				voting: {
					select: {
						mulaiPada: true,
						berakhirPada: true,
						ditutupPaksaPada: true,
					},
				},
				kandidat: { select: { id: true } },
			},
		});
		if (!row) return null;

		return {
			id: row.id,
			votingId: row.votingId,
			minPilih: row.minPilih,
			maxPilih: row.maxPilih,
			mulaiPada: row.voting.mulaiPada,
			berakhirPada: row.voting.berakhirPada,
			ditutupPaksaPada: row.voting.ditutupPaksaPada,
			kandidatIds: row.kandidat.map((k) => k.id),
		};
	}

	async replaceSuara(
		pemilihId: string,
		kategoriId: string,
		kandidatIds: string[],
	): Promise<void> {
		// Filter relasi pada deleteMany inilah alasan VotingSuara tidak perlu
		// menyimpan kategoriId.
		await prisma.$transaction([
			prisma.votingSuara.deleteMany({
				where: { pemilihId, kandidat: { kategoriId } },
			}),
			prisma.votingSuara.createMany({
				data: kandidatIds.map((kandidatId) => ({ pemilihId, kandidatId })),
			}),
		]);
	}

	async findDetail(
		id: string,
		pemilihId: string,
	): Promise<VotingDetailDTO | null> {
		const row = await prisma.voting.findUnique({
			where: { id },
			include: {
				kategori: {
					orderBy: { urutan: "asc" },
					include: {
						kandidat: {
							include: {
								pegawai: {
									select: {
										id: true,
										nama: true,
										foto: true,
										unitKerja: true,
										aktif: true,
									},
								},
							},
						},
					},
				},
			},
		});
		if (!row) return null;

		const [tally, pilihanSaya, pemilih, totalEligible] = await Promise.all([
			prisma.votingSuara.groupBy({
				by: ["kandidatId"],
				where: { kandidat: { kategori: { votingId: id } } },
				_count: { _all: true },
			}),
			prisma.votingSuara.findMany({
				where: { pemilihId, kandidat: { kategori: { votingId: id } } },
				select: { kandidatId: true },
			}),
			// Pegawai berbeda yang sudah memberi suara di voting ini (lintas kategori).
			prisma.votingSuara.findMany({
				where: { kandidat: { kategori: { votingId: id } } },
				select: { pemilihId: true },
				distinct: ["pemilihId"],
			}),
			prisma.user.count({ where: { aktif: true } }),
		]);

		const suaraPer = new Map(tally.map((t) => [t.kandidatId, t._count._all]));
		const dipilihSaya = new Set(pilihanSaya.map((p) => p.kandidatId));

		return {
			id: row.id,
			judul: row.judul,
			deskripsi: row.deskripsi,
			mulaiPada: row.mulaiPada.toISOString(),
			berakhirPada: row.berakhirPada.toISOString(),
			shareToken: row.shareToken,
			status: votingStatus(
				row.mulaiPada,
				row.berakhirPada,
				new Date(),
				row.ditutupPaksaPada,
			),
			jumlahPemilih: pemilih.length,
			totalPemilih: totalEligible,
			kategori: row.kategori.map((k) => {
				const kandidat: KandidatDTO[] = k.kandidat.map((c) => ({
					id: c.id,
					pegawaiId: c.pegawai.id,
					nama: c.pegawai.nama,
					foto: c.pegawai.foto,
					unitKerja: c.pegawai.unitKerja,
					aktif: c.pegawai.aktif,
				}));

				const skor = kandidat.map((c) => ({
					...c,
					suara: suaraPer.get(c.id) ?? 0,
				}));
				const tertinggi = Math.max(0, ...skor.map((s) => s.suara));

				return {
					id: k.id,
					label: k.label,
					deskripsi: k.deskripsi,
					minPilih: k.minPilih,
					maxPilih: k.maxPilih,
					urutan: k.urutan,
					kandidat,
					pilihanSaya: kandidat
						.filter((c) => dipilihSaya.has(c.id))
						.map((c) => c.id),
					// Seri = pemenang bersama. Kategori tanpa satu pun suara: tidak ada
					// pemenang, karena tertinggi bernilai 0.
					hasil: skor
						.map((s) => ({
							...s,
							pemenang: tertinggi > 0 && s.suara === tertinggi,
						}))
						.sort((a, b) => b.suara - a.suara),
				};
			}),
		};
	}

	async partisipasi(votingId: string): Promise<PartisipasiView> {
		// ponytail: agregasi di JS, bukan groupBy. groupBy.by hanya menerima field
		// skalar model itu sendiri, dan kategoriId bukan skalar milik VotingSuara.
		// Aman di skala puluhan sampai ribuan pegawai; kalau kelak jadi hambatan,
		// denormalisasi kategoriId ke VotingSuara barulah membuka jalan groupBy.
		const [kategori, suara, pegawai] = await Promise.all([
			prisma.votingKategori.findMany({
				where: { votingId },
				orderBy: { urutan: "asc" },
				select: { id: true, label: true },
			}),
			prisma.votingSuara.findMany({
				where: { kandidat: { kategori: { votingId } } },
				select: { pemilihId: true, kandidat: { select: { kategoriId: true } } },
			}),
			prisma.user.findMany({
				where: { aktif: true },
				orderBy: { nama: "asc" },
				select: { id: true, nama: true, nomorWa: true },
			}),
		]);

		const terisi = new Map<string, Set<string>>();
		for (const s of suara) {
			const set = terisi.get(s.pemilihId) ?? new Set<string>();
			set.add(s.kandidat.kategoriId);
			terisi.set(s.pemilihId, set);
		}

		return {
			totalKategori: kategori.length,
			baris: pegawai.map((p) => {
				const sudahSet = terisi.get(p.id) ?? new Set<string>();
				return {
					pegawaiId: p.id,
					nama: p.nama,
					nomorWa: p.nomorWa,
					sudah: sudahSet.size,
					kategoriBelum: kategori
						.filter((k) => !sudahSet.has(k.id))
						.map((k) => k.label),
				};
			}),
		};
	}
}

import type { Voting } from "@/core/entities/Voting";
import type { VotingStatus } from "@/core/use-cases/voting/voting-status";

export type CreateVotingKategoriDTO = {
	label: string;
	deskripsi: string | null;
	minPilih: number;
	maxPilih: number;
	urutan: number;
	/** userId pegawai. Minimal 2 — kategori berkandidat tunggal membocorkan suara. */
	kandidatIds: string[];
};

export type CreateVotingDTO = {
	judul: string;
	deskripsi: string | null;
	mulaiPada: Date;
	berakhirPada: Date;
	kategori: CreateVotingKategoriDTO[];
};

/** id hadir = kategori existing yang diacu; tidak ada = kategori baru. */
export type UpdateVotingKategoriDTO = CreateVotingKategoriDTO & { id?: string };

export type UpdateVotingDTO = {
	judul?: string;
	deskripsi?: string | null;
	mulaiPada?: Date;
	berakhirPada?: Date;
	/**
	 * Bila ada, mengganti seluruh daftar kategori voting ini. Field kategori
	 * (label/deskripsi/min-maks/daftar kandidat) bebas diedit kapan pun,
	 * termasuk saat sudah ada suara masuk. Satu-satunya penjagaan: menghapus
	 * kandidat yang SUDAH punya suara wajib dikonfirmasi lewat
	 * `konfirmasiHapusKandidatBersuara`; lihat UpdateVoting.
	 */
	kategori?: UpdateVotingKategoriDTO[];
	/**
	 * pegawaiId kandidat berjumlah suara yang superadmin secara eksplisit
	 * mengonfirmasi penghapusannya (baik karena kandidatnya dihapus dari
	 * kategori, maupun karena seluruh kategorinya dihapus). Suara kandidat
	 * tsb ikut terhapus permanen begitu dikonfirmasi.
	 */
	konfirmasiHapusKandidatBersuara?: string[];
};

/** Proyeksi kategori untuk kebutuhan edit — membawa jumlah suara per kandidat
 * agar UpdateVoting bisa menentukan penghapusan kandidat mana yang butuh
 * konfirmasi eksplisit. */
export type VotingKategoriEditDTO = {
	id: string;
	label: string;
	deskripsi: string | null;
	minPilih: number;
	maxPilih: number;
	urutan: number;
	/** Kandidat existing kategori ini beserta jumlah suaranya masing-masing. */
	kandidat: Array<{ pegawaiId: string; jumlahSuara: number }>;
};

export type SyncKategoriDTO = {
	update: Array<CreateVotingKategoriDTO & { id: string }>;
	create: CreateVotingKategoriDTO[];
	deleteIds: string[];
};

/** Proyeksi ringkas untuk CastBallot — cukup untuk semua pemeriksaannya. */
export type VotingKategoriContext = {
	id: string;
	votingId: string;
	minPilih: number;
	maxPilih: number;
	mulaiPada: Date;
	berakhirPada: Date;
	ditutupPaksaPada?: Date | null;
	/** id VotingKandidat, bukan userId. */
	kandidatIds: string[];
};

export type VotingRingkasDTO = {
	id: string;
	judul: string;
	deskripsi: string | null;
	mulaiPada: string;
	berakhirPada: string;
	shareToken: string;
	status: VotingStatus;
	jumlahKategori: number;
	/** Hanya terisi saat status SELESAI: nama pemenang per kategori, untuk
	 * pratinjau ringkas di daftar voting tanpa harus membuka detail. */
	pemenang?: Array<{ kategori: string; nama: string }>;
};

export type KandidatDTO = {
	id: string;
	pegawaiId: string;
	nama: string;
	foto: string | null;
	unitKerja: string | null;
	/** Akun pegawai sudah dinonaktifkan. Murni penanda UI — ia tetap bisa dipilih. */
	aktif: boolean;
};

export type HasilKandidat = KandidatDTO & { suara: number; pemenang: boolean };

export type VotingKategoriDetailDTO = {
	id: string;
	label: string;
	deskripsi: string | null;
	minPilih: number;
	maxPilih: number;
	urutan: number;
	kandidat: KandidatDTO[];
	/** id VotingKandidat yang dipilih viewer. */
	pilihanSaya: string[];
	/** Hanya terisi saat status SELESAI — disaring oleh GetVoting. */
	hasil?: HasilKandidat[];
};

export type VotingDetailDTO = {
	id: string;
	judul: string;
	deskripsi: string | null;
	mulaiPada: string;
	berakhirPada: string;
	shareToken: string;
	status: VotingStatus;
	kategori: VotingKategoriDetailDTO[];
	/** Hanya terisi saat status SELESAI — disaring oleh GetVoting. Memberi konteks
	 * kredibilitas hasil tanpa membocorkan siapa memilih siapa. */
	jumlahPemilih?: number;
	/** Total pegawai aktif yang eligible memilih. */
	totalPemilih?: number;
};

// Pantauan partisipasi untuk SUPERADMIN. Hanya membawa sudah/belum per
// kategori — tidak pernah membawa siapa memilih siapa.
export type PartisipasiBaris = {
	pegawaiId: string;
	nama: string;
	nomorWa: string | null;
	sudah: number;
	kategoriBelum: string[];
};

export type PartisipasiView = {
	totalKategori: number;
	baris: PartisipasiBaris[];
};

export type VotingShareSummary = {
	id: string;
	judul: string;
	deskripsi: string | null;
	mulaiPada: Date;
	berakhirPada: Date;
	/** Diisi saat SUPERADMIN menutup voting lebih awal. */
	ditutupPaksaPada: Date | null;
	jumlahKategori: number;
};

export interface IVotingRepository {
	create(data: CreateVotingDTO): Promise<Voting>;
	findById(id: string): Promise<Voting | null>;
	findByShareToken(token: string): Promise<VotingShareSummary | null>;
	findDetail(id: string, pemilihId: string): Promise<VotingDetailDTO | null>;
	list(): Promise<VotingRingkasDTO[]>;
	update(id: string, data: Omit<UpdateVotingDTO, "kategori">): Promise<Voting>;
	forceClose(id: string, at?: Date): Promise<Voting>;
	listKategoriUntukEdit(votingId: string): Promise<VotingKategoriEditDTO[]>;
	syncKategori(votingId: string, dto: SyncKategoriDTO): Promise<void>;
	delete(id: string): Promise<void>;
	findKategoriContext(
		kategoriId: string,
	): Promise<VotingKategoriContext | null>;
	replaceSuara(
		pemilihId: string,
		kategoriId: string,
		kandidatIds: string[],
	): Promise<void>;
	partisipasi(votingId: string): Promise<PartisipasiView>;
}

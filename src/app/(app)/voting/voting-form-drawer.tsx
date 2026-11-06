"use client";

import { useState } from "react";

import { Button } from "@/presentation/components/ui/button";
import { Input } from "@/presentation/components/ui/input";
import { Label } from "@/presentation/components/ui/label";
import { Textarea } from "@/presentation/components/ui/textarea";
import { DatePicker } from "@/presentation/components/ui/date-picker";

import { Drawer } from "@/presentation/components/drawer";
import { Icon } from "@/presentation/components/icon";
import { Modal, ModalActions } from "@/presentation/components/modal";
import { ApiClientError } from "@/presentation/lib/api-client";
import { useUserList } from "@/presentation/hooks/use-users";
import {
	useCreateVoting,
	useUpdateVoting,
	useVotingKategoriUntukEdit,
	type VotingDetailDTO,
	type VotingKategoriEditDTO,
} from "@/presentation/hooks/use-voting";

import { KandidatPicker } from "./kandidat-picker";

type KategoriForm = {
	id?: string;
	label: string;
	deskripsi: string;
	minPilih: number;
	maxPilih: number;
	kandidatIds: string[];
};

type KandidatBersuaraDihapus = {
	pegawaiId: string;
	nama: string;
	kategoriLabel: string;
	jumlahSuara: number;
};

const kategoriKosong = (): KategoriForm => ({
	label: "",
	deskripsi: "",
	minPilih: 1,
	maxPilih: 1,
	kandidatIds: [],
});

/** Petakan kategori tersimpan (dari VotingDetailDTO) ke bentuk form edit.
 * Diekspor supaya bisa diuji tanpa render komponen. */
export function buildKategoriFormFromDetail(voting: VotingDetailDTO): KategoriForm[] {
	return voting.kategori.map((k) => ({
		id: k.id,
		label: k.label,
		deskripsi: k.deskripsi ?? "",
		minPilih: k.minPilih,
		maxPilih: k.maxPilih,
		kandidatIds: k.kandidat.map((c) => c.pegawaiId),
	}));
}

/** Peta pegawaiId → jumlah suara untuk satu kategori, dari data server.
 * Hanya memuat kandidat yang benar-benar bersuara (jumlahSuara > 0) — dipakai
 * untuk menampilkan peringatan di picker kandidat. Diekspor supaya bisa
 * diuji tanpa render komponen. */
export function suaraMapUntukKategori(
	kategoriId: string | undefined,
	kategoriEdit: VotingKategoriEditDTO[] | undefined,
): Map<string, number> {
	if (!kategoriId || !kategoriEdit) return new Map();
	const found = kategoriEdit.find((k) => k.id === kategoriId);
	return new Map(
		(found?.kandidat ?? [])
			.filter((c) => c.jumlahSuara > 0)
			.map((c) => [c.pegawaiId, c.jumlahSuara]),
	);
}

/** Kandidat bersuara yang akan hilang bila form ini disimpan apa adanya —
 * baik karena kategorinya dihapus penuh maupun kandidatnya dicoret dari
 * kategori yang tetap ada. Dibandingkan terhadap data server asli
 * (`kategoriEdit`), bukan state form, supaya kategori yang sudah dihapus
 * dari array tetap terhitung. Diekspor supaya bisa diuji tanpa render. */
export function hitungKandidatBersuaraDihapus(
	kategoriForm: KategoriForm[],
	kategoriEdit: VotingKategoriEditDTO[],
	namaPegawai: Map<string, string>,
): KandidatBersuaraDihapus[] {
	const formById = new Map(
		kategoriForm.filter((k) => k.id).map((k) => [k.id as string, k]),
	);
	const hasil: KandidatBersuaraDihapus[] = [];
	for (const asal of kategoriEdit) {
		const current = formById.get(asal.id);
		for (const c of asal.kandidat) {
			if (c.jumlahSuara <= 0) continue;
			const masihAda = current?.kandidatIds.includes(c.pegawaiId) ?? false;
			if (!masihAda) {
				hasil.push({
					pegawaiId: c.pegawaiId,
					nama: namaPegawai.get(c.pegawaiId) ?? c.pegawaiId,
					kategoriLabel: asal.label,
					jumlahSuara: c.jumlahSuara,
				});
			}
		}
	}
	return hasil;
}

export function VotingFormDrawer({
	onClose,
	voting,
}: {
	onClose: () => void;
	voting?: VotingDetailDTO;
}) {
	const editing = !!voting;
	const { data: pegawai } = useUserList({ aktif: true });
	const kategoriEdit = useVotingKategoriUntukEdit(voting?.id, editing);
	const createMutation = useCreateVoting();
	const updateMutation = useUpdateVoting(voting?.id ?? "");
	const mutation = editing ? updateMutation : createMutation;
	const isPending = mutation.isPending;

	const [judul, setJudul] = useState("");
	const [deskripsi, setDeskripsi] = useState("");
	const [mulaiPada, setMulaiPada] = useState<Date | undefined>();
	const [berakhirPada, setBerakhirPada] = useState<Date | undefined>();
	const [kategori, setKategori] = useState<KategoriForm[]>([kategoriKosong()]);
	const [errorMsg, setErrorMsg] = useState<string | null>(null);
	const [seeded, setSeeded] = useState(false);
	const [pendingHapusSuara, setPendingHapusSuara] = useState<
		KandidatBersuaraDihapus[] | null
	>(null);

	// Isi state awal dari data voting existing sekali saja saat mode edit.
	// Tidak menunggu kategoriEdit — field kategori bebas diedit terlepas dari
	// suara, jadi form bisa langsung terisi begitu `voting` tersedia.
	// Render-time adjust, mengikuti pola prevData di voting-detail.tsx —
	// hindari setState di effect.
	if (editing && !seeded && voting) {
		setSeeded(true);
		setJudul(voting.judul);
		setDeskripsi(voting.deskripsi ?? "");
		setMulaiPada(new Date(voting.mulaiPada));
		setBerakhirPada(new Date(voting.berakhirPada));
		setKategori(buildKategoriFormFromDetail(voting));
	}

	const namaPegawai = new Map<string, string>();
	voting?.kategori.forEach((k) => k.kandidat.forEach((c) => namaPegawai.set(c.pegawaiId, c.nama)));

	const patchKategori = (i: number, patch: Partial<KategoriForm>) =>
		setKategori((prev) =>
			prev.map((k, idx) => (idx === i ? { ...k, ...patch } : k)),
		);

	const toggleKandidat = (i: number, pegawaiId: string) =>
		setKategori((prev) =>
			prev.map((k, idx) =>
				idx !== i
					? k
					: {
							...k,
							kandidatIds: k.kandidatIds.includes(pegawaiId)
								? k.kandidatIds.filter((id) => id !== pegawaiId)
								: [...k.kandidatIds, pegawaiId],
						},
			),
		);

	const hapusKategori = (i: number) =>
		setKategori((prev) => (prev.length > 1 ? prev.filter((_, idx) => idx !== i) : prev));

	// Cermin aturan Zod + use case, supaya tombol mati sebelum request terkirim.
	const valid =
		judul.trim().length >= 3 &&
		mulaiPada &&
		berakhirPada &&
		berakhirPada > mulaiPada &&
		kategori.length > 0 &&
		kategori.every(
			(k) =>
				k.label.trim().length > 0 &&
				k.kandidatIds.length >= 2 &&
				k.minPilih >= 1 &&
				k.maxPilih >= k.minPilih &&
				k.maxPilih <= k.kandidatIds.length,
		);

	// Data suara belum tentu siap; jangan izinkan simpan sebelum tahu pasti
	// kandidat mana yang akan kehilangan suara, supaya peringatan tidak
	// pernah terlewat.
	const dataSuaraBelumSiap = editing && kategoriEdit.isLoading;

	async function submitPayload(konfirmasi: string[]) {
		setErrorMsg(null);
		try {
			if (!mulaiPada || !berakhirPada) throw new Error("Tanggal mulai dan berakhir harus diisi");
			const payload = {
				judul: judul.trim(),
				deskripsi: deskripsi.trim() || null,
				mulaiPada: new Date(mulaiPada.getFullYear(), mulaiPada.getMonth(), mulaiPada.getDate(), 0, 0, 0),
				berakhirPada: new Date(berakhirPada.getFullYear(), berakhirPada.getMonth(), berakhirPada.getDate(), 23, 59, 59),
				kategori: kategori.map((k, urutan) => ({
					id: k.id,
					label: k.label.trim(),
					deskripsi: k.deskripsi.trim() || null,
					minPilih: k.minPilih,
					maxPilih: k.maxPilih,
					urutan,
					kandidatIds: k.kandidatIds,
				})),
				...(konfirmasi.length > 0
					? { konfirmasiHapusKandidatBersuara: konfirmasi }
					: {}),
			};
			await mutation.mutateAsync(payload);
			onClose();
		} catch (e) {
			setErrorMsg(
				e instanceof ApiClientError ? e.message : "Gagal menyimpan voting.",
			);
		}
	}

	function handleSimpan() {
		if (editing && kategoriEdit.data) {
			const akanHilang = hitungKandidatBersuaraDihapus(
				kategori,
				kategoriEdit.data,
				namaPegawai,
			);
			if (akanHilang.length > 0) {
				setPendingHapusSuara(akanHilang);
				return;
			}
		}
		void submitPayload([]);
	}

	const footer = (
		<>
			<Button variant="ghost" onClick={onClose} disabled={isPending}>
				Batal
			</Button>
			<Button
				onClick={handleSimpan}
				loading={isPending}
				disabled={!valid || isPending || dataSuaraBelumSiap}
			>
				Simpan
			</Button>
		</>
	);

	return (
		<Drawer
			open
			onClose={onClose}
			icon="award"
			title={editing ? "Edit Voting" : "Buat Voting"}
			desc={
				editing
					? "Ubah detail voting. Menghapus kandidat yang sudah bersuara akan meminta konfirmasi karena suaranya ikut terhapus."
					: "Isi detail event voting beserta kategori penghargaan."
			}
			footer={footer}
		>
			{/* Detail event */}
			<div className="t-field">
				<Label className="text-sm" htmlFor="vf-judul">
					Judul <span style={{ color: "hsl(var(--feedback-danger))" }}>*</span>
				</Label>
				<Input
					id="vf-judul"
					value={judul}
					onChange={(e) => setJudul(e.target.value)}
					placeholder="mis. Penghargaan Triwulan III"
					maxLength={120}
					autoComplete="off"
				/>
				<div className="t-hintsm">Min. 3 karakter, maks. 120.</div>
			</div>

			<div className="t-field">
				<Label className="text-sm" htmlFor="vf-deskripsi">
					Deskripsi
				</Label>
				<Textarea
					className="text-sm"
					id="vf-deskripsi"
					value={deskripsi}
					onChange={(e) => setDeskripsi(e.target.value)}
					placeholder="Penjelasan singkat tujuan voting (opsional)"
					maxLength={1000}
					rows={3}
				/>
			</div>

			<div
				className="t-field"
				style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12, marginBottom: 0 }}
			>
				<div className="t-field">
					<Label className="text-sm" htmlFor="vf-mulai">
						Tanggal Mulai{" "}
						<span style={{ color: "hsl(var(--feedback-danger))" }}>*</span>
					</Label>
					<DatePicker
						date={mulaiPada}
						onChange={setMulaiPada}
						placeholder="Pilih tanggal mulai"
					/>
				</div>
				<div className="t-field">
					<Label className="text-sm" htmlFor="vf-berakhir">
						Tanggal Berakhir{" "}
						<span style={{ color: "hsl(var(--feedback-danger))" }}>*</span>
					</Label>
					<DatePicker
						date={berakhirPada}
						onChange={setBerakhirPada}
						placeholder="Pilih tanggal berakhir"
					/>
				</div>
			</div>
			<div className="t-hintsm">
				Tanggal berakhir harus setelah tanggal mulai. Voting dibuka sejak
				awal hari tanggal mulai dan ditutup di akhir hari tanggal berakhir.
				Status (Terjadwal / Berlangsung / Selesai) diturunkan dari rentang ini.
			</div>

			<hr
				style={{
					border: "none",
					borderTop: "1px solid hsl(var(--border-subtle))",
					margin: "18px 0",
				}}
			/>

			{/* Kategori penghargaan */}
			<div
				style={{
					display: "flex",
					alignItems: "center",
					justifyContent: "space-between",
					marginBottom: 8,
				}}
			>
				<span
					style={{
						fontSize: 13,
						fontWeight: 600,
						color: "hsl(var(--content-primary))",
					}}
				>
					Kategori Penghargaan{" "}
					<span style={{ color: "hsl(var(--feedback-danger))" }}>*</span>
				</span>
			</div>

			{kategori.map((k, i) => {
				const suaraMap = suaraMapUntukKategori(k.id, kategoriEdit.data);
				return (
					<div
						key={k.id ?? i}
						style={{
							border: "1px solid hsl(var(--border-subtle))",
							borderRadius: "var(--radius-lg)",
							padding: 14,
							marginBottom: 12,
							background: "hsl(var(--surface-sunken))",
						}}
					>
						<div
							style={{
								display: "flex",
								alignItems: "center",
								justifyContent: "space-between",
								marginBottom: 10,
							}}
						>
							<span
								style={{
									fontSize: 11,
									fontWeight: 700,
									textTransform: "uppercase",
									letterSpacing: "0.05em",
									color: "hsl(var(--content-secondary))",
								}}
							>
								Kategori {i + 1}
							</span>
							{kategori.length > 1 && (
								<Button
									variant="ghost"
									size="sm"
									type="button"
									onClick={() => hapusKategori(i)}
									disabled={isPending}
								>
									<Icon name="trash" size={14} /> Hapus
								</Button>
							)}
						</div>

						<div className="t-field" style={{ marginBottom: 10 }}>
							<Label className="text-sm" htmlFor={`vf-klabel-${i}`}>
								Nama Kategori{" "}
								<span style={{ color: "hsl(var(--feedback-danger))" }}>*</span>
							</Label>
							<Input
								id={`vf-klabel-${i}`}
								value={k.label}
								placeholder="mis. Pegawai Terbaik"
								onChange={(e) => patchKategori(i, { label: e.target.value })}
								maxLength={80}
								autoComplete="off"
							/>
						</div>

						<div
							className="t-field"
							style={{
								display: "grid",
								gridTemplateColumns: "1fr 1fr",
								gap: 12,
								marginBottom: 10,
							}}
						>
							<div>
								<Label className="text-sm" htmlFor={`vf-min-${i}`}>
									Pilih Minimal
								</Label>
								<Input
									id={`vf-min-${i}`}
									type="number"
									min={1}
									value={k.minPilih}
									onChange={(e) =>
										patchKategori(i, {
											minPilih: Math.max(1, Number(e.target.value)),
										})
									}
								/>
							</div>
							<div>
								<Label className="text-sm" htmlFor={`vf-max-${i}`}>
									Pilih Maksimal
								</Label>
								<Input
									id={`vf-max-${i}`}
									type="number"
									min={1}
									value={k.maxPilih}
									onChange={(e) =>
										patchKategori(i, {
											maxPilih: Math.max(1, Number(e.target.value)),
										})
									}
								/>
							</div>
						</div>

						{suaraMap.size > 0 && (
							<div
								className="t-hintsm"
								style={{
									margin: "0 0 10px",
									color: "hsl(var(--feedback-warning))",
								}}
							>
								Sudah ada suara untuk:{" "}
								{[...suaraMap.entries()]
									.map(([pegawaiId, n]) => `${namaPegawai.get(pegawaiId) ?? pegawaiId} (${n})`)
									.join(", ")}
								. Menghapus kandidat ini akan meminta konfirmasi karena suaranya ikut hilang.
							</div>
						)}

						{/* Kandidat — multi-select dengan pencarian; state diisolasi per-kategori. */}
						<KandidatPicker
							pegawai={pegawai ?? []}
							selectedIds={k.kandidatIds}
							onToggle={(pegawaiId) => toggleKandidat(i, pegawaiId)}
							onSelectAll={(ids) => patchKategori(i, { kandidatIds: ids })}
							terlaluSedikit={k.maxPilih > k.kandidatIds.length}
						/>
					</div>
				);
			})}

			<Button
				variant="ghost"
				type="button"
				onClick={() => setKategori((prev) => [...prev, kategoriKosong()])}
				disabled={isPending}
				style={{ width: "100%", justifyContent: "center" }}
			>
				<Icon name="plus" size={16} /> Tambah Kategori
			</Button>

			{errorMsg && (
				<div
					style={{
						marginTop: 14,
						padding: "10px 12px",
						borderRadius: "var(--radius-md)",
						background: "hsl(var(--feedback-danger) / .08)",
						border: "1px solid hsl(var(--feedback-danger) / .3)",
						fontSize: 13,
						color: "hsl(var(--feedback-danger))",
					}}
				>
					{errorMsg}
				</div>
			)}

			<Modal
				open={pendingHapusSuara !== null}
				onClose={() => setPendingHapusSuara(null)}
				icon="alert"
				title="Hapus Suara Kandidat?"
				desc="Kandidat berikut akan dihapus beserta suaranya. Tindakan ini permanen."
				footer={
					<ModalActions
						cancelLabel="Batal"
						confirmLabel="Ya, Hapus & Simpan"
						destructive
						busy={isPending}
						onCancel={() => setPendingHapusSuara(null)}
						onConfirm={async () => {
							const konfirmasi = (pendingHapusSuara ?? []).map((p) => p.pegawaiId);
							setPendingHapusSuara(null);
							await submitPayload(konfirmasi);
						}}
					/>
				}
			>
				<ul style={{ margin: 0, paddingLeft: 18, fontSize: 13, color: "hsl(var(--content-secondary))" }}>
					{(pendingHapusSuara ?? []).map((p) => (
						<li key={p.pegawaiId}>
							{p.nama} — {p.jumlahSuara} suara ({p.kategoriLabel})
						</li>
					))}
				</ul>
			</Modal>
		</Drawer>
	);
}

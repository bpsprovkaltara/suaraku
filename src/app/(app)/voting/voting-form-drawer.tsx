"use client";

import { useState } from "react";

import { Button, Input, Label, Textarea } from "@bpsprovkaltara/design-system";

import { Drawer } from "@/presentation/components/drawer";
import { Icon } from "@/presentation/components/icon";
import { ApiClientError } from "@/presentation/lib/api-client";
import { useUserList } from "@/presentation/hooks/use-users";
import { useCreateVoting } from "@/presentation/hooks/use-voting";

type KategoriForm = {
	label: string;
	deskripsi: string;
	minPilih: number;
	maxPilih: number;
	kandidatIds: string[];
};

const kategoriKosong = (): KategoriForm => ({
	label: "",
	deskripsi: "",
	minPilih: 1,
	maxPilih: 1,
	kandidatIds: [],
});

export function VotingFormDrawer({ onClose }: { onClose: () => void }) {
	const { data: pegawai } = useUserList({ aktif: true });
	const mutation = useCreateVoting();
	const isPending = mutation.isPending;

	const [judul, setJudul] = useState("");
	const [deskripsi, setDeskripsi] = useState("");
	const [mulaiPada, setMulaiPada] = useState("");
	const [berakhirPada, setBerakhirPada] = useState("");
	const [kategori, setKategori] = useState<KategoriForm[]>([kategoriKosong()]);
	const [errorMsg, setErrorMsg] = useState<string | null>(null);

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
		setKategori((prev) =>
			prev.length > 1 ? prev.filter((_, idx) => idx !== i) : prev,
		);

	// Cermin aturan Zod + use case, supaya tombol mati sebelum request terkirim.
	const valid =
		judul.trim().length >= 3 &&
		!!mulaiPada &&
		!!berakhirPada &&
		new Date(berakhirPada) > new Date(mulaiPada) &&
		kategori.length > 0 &&
		kategori.every(
			(k) =>
				k.label.trim().length > 0 &&
				k.kandidatIds.length >= 2 &&
				k.minPilih >= 1 &&
				k.maxPilih >= k.minPilih &&
				k.maxPilih <= k.kandidatIds.length,
		);

	async function simpan() {
		setErrorMsg(null);
		try {
			await mutation.mutateAsync({
				judul: judul.trim(),
				deskripsi: deskripsi.trim() || null,
				mulaiPada: new Date(mulaiPada),
				berakhirPada: new Date(berakhirPada),
				kategori: kategori.map((k, urutan) => ({
					label: k.label.trim(),
					deskripsi: k.deskripsi.trim() || null,
					minPilih: k.minPilih,
					maxPilih: k.maxPilih,
					urutan,
					kandidatIds: k.kandidatIds,
				})),
			});
			onClose();
		} catch (e) {
			setErrorMsg(
				e instanceof ApiClientError ? e.message : "Gagal menyimpan voting.",
			);
		}
	}

	const footer = (
		<>
			<Button variant="ghost" onClick={onClose} disabled={isPending}>
				Batal
			</Button>
			<Button
				onClick={simpan}
				loading={isPending}
				disabled={!valid || isPending}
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
			title="Buat Voting"
			desc="Isi detail event voting beserta kategori penghargaan."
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
				style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12 }}
			>
				<div>
					<Label className="text-sm" htmlFor="vf-mulai">
						Waktu Mulai{" "}
						<span style={{ color: "hsl(var(--feedback-danger))" }}>*</span>
					</Label>
					<Input
						id="vf-mulai"
						type="datetime-local"
						value={mulaiPada}
						onChange={(e) => setMulaiPada(e.target.value)}
					/>
				</div>
				<div>
					<Label className="text-sm" htmlFor="vf-berakhir">
						Waktu Berakhir{" "}
						<span style={{ color: "hsl(var(--feedback-danger))" }}>*</span>
					</Label>
					<Input
						id="vf-berakhir"
						type="datetime-local"
						value={berakhirPada}
						onChange={(e) => setBerakhirPada(e.target.value)}
					/>
				</div>
			</div>
			<div className="t-hintsm">
				Waktu berakhir harus setelah waktu mulai. Status (Terjadwal /
				Berlangsung / Selesai) diturunkan dari rentang ini.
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

			{kategori.map((k, i) => (
				<div
					key={i}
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

					{/* Kandidat — card-style multi-select, meniru role selector user-form-drawer */}
					<div className="t-field" style={{ marginBottom: 4 }}>
						<div
							style={{
								display: "flex",
								alignItems: "center",
								justifyContent: "space-between",
								gap: 8,
							}}
						>
							<Label className="text-sm">
								Kandidat{" "}
								<span style={{ color: "hsl(var(--feedback-danger))" }}>*</span>
							</Label>
							<Button
								variant="ghost"
								size="sm"
								type="button"
								onClick={() =>
									patchKategori(i, {
										kandidatIds: (pegawai ?? []).map((p) => p.id),
									})
								}
								disabled={!pegawai || pegawai.length === 0}
							>
								Pilih semua
							</Button>
						</div>
						<div className="t-hintsm" style={{ marginBottom: 8 }}>
							Minimal 2 kandidat. Terpilih: {k.kandidatIds.length}.
							{k.maxPilih > k.kandidatIds.length && (
								<span style={{ color: "hsl(var(--feedback-danger))" }}>
									{" "}
									Maksimal pilih melebihi jumlah kandidat.
								</span>
							)}
						</div>
						<div
							style={{
								display: "grid",
								gridTemplateColumns: "1fr 1fr",
								gap: 8,
								maxHeight: 240,
								overflowY: "auto",
							}}
						>
							{(pegawai ?? []).map((p) => {
								const isSelected = k.kandidatIds.includes(p.id);
								return (
									<button
										key={p.id}
										type="button"
										aria-pressed={isSelected}
										onClick={() => toggleKandidat(i, p.id)}
										style={{
											display: "flex",
											alignItems: "center",
											gap: 10,
											padding: "9px 11px",
											border: `1.5px solid ${
												isSelected
													? "hsl(var(--brand-primary))"
													: "hsl(var(--border-default))"
											}`,
											borderRadius: "var(--radius-md)",
											background: isSelected
												? "hsl(var(--brand-primary) / .08)"
												: "hsl(var(--surface-raised))",
											cursor: "pointer",
											textAlign: "left",
											transition: "border-color 150ms, background 150ms",
											userSelect: "none",
											width: "100%",
											fontFamily: "inherit",
										}}
									>
										<div
											style={{
												width: 16,
												height: 16,
												borderRadius: 4,
												border: `2px solid ${
													isSelected
														? "hsl(var(--brand-primary))"
														: "hsl(var(--border-strong))"
												}`,
												background: isSelected
													? "hsl(var(--brand-primary))"
													: "transparent",
												flexShrink: 0,
												display: "flex",
												alignItems: "center",
												justifyContent: "center",
												transition: "all 150ms",
											}}
										>
											{isSelected && (
												<svg width="9" height="9" viewBox="0 0 9 9" fill="none">
													<path
														d="M1.5 4.5L3.5 6.5L7.5 2.5"
														stroke="white"
														strokeWidth="1.5"
														strokeLinecap="round"
														strokeLinejoin="round"
													/>
												</svg>
											)}
										</div>
										<span
											style={{
												fontSize: 13,
												fontWeight: 500,
												color: isSelected
													? "hsl(var(--brand-primary))"
													: "hsl(var(--content-primary))",
												minWidth: 0,
												overflow: "hidden",
												textOverflow: "ellipsis",
												whiteSpace: "nowrap",
											}}
										>
											{p.nama}
										</span>
									</button>
								);
							})}
						</div>
					</div>
				</div>
			))}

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
		</Drawer>
	);
}

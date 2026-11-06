"use client";

import { useMemo, useState } from "react";

import { Button } from "@/presentation/components/ui/button";
import { Input } from "@/presentation/components/ui/input";
import { Label } from "@/presentation/components/ui/label";
import {
	Select,
	SelectContent,
	SelectItem,
	SelectTrigger,
	SelectValue,
} from "@/presentation/components/ui/select";

import type { JenisKelamin } from "@/core/entities/enums";
import { Icon } from "@/presentation/components/icon";

export type PegawaiRingkas = {
	id: string;
	nama: string;
	nipBps: string | null;
	unitKerja: string | null;
	jenisKelamin: JenisKelamin | null;
};

/** Diekspor untuk diuji langsung tanpa render (lihat tests/kandidat-picker-filter.test.ts). */
export function filterKandidat(
	pegawai: PegawaiRingkas[],
	query: string,
	jenisKelamin: "" | JenisKelamin,
): PegawaiRingkas[] {
	const q = query.trim().toLowerCase();
	return pegawai
		.filter((p) => !jenisKelamin || p.jenisKelamin === jenisKelamin)
		.filter((p) => {
			if (!q) return true;
			return [p.nama, p.nipBps, p.unitKerja]
				.filter((s): s is string => Boolean(s))
				.some((s) => s.toLowerCase().includes(q));
		});
}

/**
 * Multi-select kandidat berbasis kartu, dengan pencarian instan. State pencarian
 * dipegang lokal per-kategori sehingga query di Kategori 1 tidak bocor ke Kategori 2.
 * Pencarian menyasar nama, NIP BPS, dan unit kerja — tiga sumber disambiguasi
 * yang paling sering dipakai admin saat memilih kandidat penghargaan.
 */
export function KandidatPicker({
	pegawai,
	selectedIds,
	onToggle,
	onSelectAll,
	terlaluSedikit,
}: {
	pegawai: PegawaiRingkas[];
	selectedIds: string[];
	onToggle: (pegawaiId: string) => void;
	onSelectAll: (ids: string[]) => void;
	terlaluSedikit: boolean;
}) {
	const [q, setQ] = useState("");
	const [jk, setJk] = useState<"" | JenisKelamin>("");
	const query = q.trim().toLowerCase();

	const terpilih = new Set(selectedIds);

	const hasil = useMemo(() => filterKandidat(pegawai, q, jk), [pegawai, q, jk]);

	return (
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
					onClick={() => onSelectAll(hasil.map((p) => p.id))}
					disabled={hasil.length === 0}
				>
					Pilih tampil
				</Button>
			</div>
			<div className="t-hintsm" style={{ marginBottom: 8 }}>
				Minimal 2 kandidat. Terpilih: {selectedIds.length}.
				{terlaluSedikit && (
					<span style={{ color: "hsl(var(--feedback-danger))" }}>
						{" "}
						Maksimal pilih melebihi jumlah kandidat.
					</span>
				)}
			</div>

			{/* Pencarian & filter jenis kelamin — muncul saat daftar pegawai cukup panjang untuk diringankan. */}
			{pegawai.length > 8 && (
				<div style={{ display: "flex", gap: 8, marginBottom: 8 }}>
					<div style={{ position: "relative", flex: 1 }}>
						<Icon
							name="search"
							size={14}
							style={{
								position: "absolute",
								left: 11,
								top: "50%",
								transform: "translateY(-50%)",
								color: "hsl(var(--content-tertiary))",
								pointerEvents: "none",
							}}
						/>
						<Input
							value={q}
							onChange={(e) => setQ(e.target.value)}
							placeholder="Cari nama, NIP, atau unit kerja…"
							autoComplete="off"
							style={{ paddingLeft: 30 }}
							aria-label="Cari pegawai kandidat"
						/>
					</div>
					<Select
						value={jk || "__semua__"}
						onValueChange={(v) => setJk(v === "__semua__" ? "" : (v as JenisKelamin))}
					>
						<SelectTrigger style={{ width: 140 }} aria-label="Filter jenis kelamin">
							<SelectValue />
						</SelectTrigger>
						<SelectContent>
							<SelectItem value="__semua__">Semua</SelectItem>
							<SelectItem value="LAKI_LAKI">Laki-laki</SelectItem>
							<SelectItem value="PEREMPUAN">Perempuan</SelectItem>
						</SelectContent>
					</Select>
				</div>
			)}

			{hasil.length === 0 ? (
				<div
					className="t-empty"
					style={{ padding: "18px 0", marginTop: 0 }}
				>
					{query || jk
						? `Tidak ada pegawai cocok dengan filter${query ? ` “${q.trim()}”` : ""}.`
						: "Belum ada pegawai aktif."}
				</div>
			) : (
				<div
					style={{
						display: "grid",
						gridTemplateColumns: "1fr 1fr",
						gap: 8,
						maxHeight: 240,
						overflowY: "auto",
					}}
				>
					{hasil.map((p) => {
						const isSelected = terpilih.has(p.id);
						return (
							<button
								key={p.id}
								type="button"
								aria-pressed={isSelected}
								onClick={() => onToggle(p.id)}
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
								<div style={{ flex: 1, minWidth: 0 }}>
									<div
										style={{
											fontSize: 13,
											fontWeight: 500,
											color: isSelected
												? "hsl(var(--brand-primary))"
												: "hsl(var(--content-primary))",
											overflow: "hidden",
											textOverflow: "ellipsis",
											whiteSpace: "nowrap",
										}}
									>
										{p.nama}
									</div>
									{p.unitKerja && (
										<div
											style={{
												fontSize: 11,
												color: "hsl(var(--content-tertiary))",
												marginTop: 2,
												overflow: "hidden",
												textOverflow: "ellipsis",
												whiteSpace: "nowrap",
											}}
										>
											{p.unitKerja}
										</div>
									)}
								</div>
							</button>
						);
					})}
				</div>
			)}
		</div>
	);
}

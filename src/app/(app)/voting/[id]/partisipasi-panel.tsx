"use client";

import { useMemo, useState } from "react";
import { Checkbox } from "@/presentation/components/ui/checkbox";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/presentation/components/ui/table";

import { useVotingPartisipasi } from "@/presentation/hooks/use-voting";
import { FADE_IN } from "@/presentation/lib/motion-classes";

const SUCCESS = "hsl(var(--feedback-success))";
const WARNING = "hsl(var(--feedback-warning))";

export function PartisipasiPanel({ votingId }: { votingId: string }) {
	const { data, isLoading } = useVotingPartisipasi(votingId);
	const [hanyaBelum, setHanyaBelum] = useState(true);

	const baris = useMemo(() => {
		if (!data) return [];
		return hanyaBelum
			? data.baris.filter((b) => b.sudah < data.totalKategori)
			: data.baris;
	}, [data, hanyaBelum]);

	const sudahLengkap = data
		? data.baris.every((b) => b.sudah >= data.totalKategori)
		: false;
	const totalPemilih = data?.baris.length ?? 0;
	const lengkapCount =
		data?.baris.filter((b) => b.sudah >= (data?.totalKategori ?? 0)).length ??
		0;

	return (
		<section
			style={{
				border: "1px solid hsl(var(--border-subtle))",
				borderRadius: "var(--radius-lg)",
				background: "hsl(var(--surface-raised))",
				padding: "18px 20px",
				marginTop: 22,
			}}
		>
			<div
				style={{
					display: "flex",
					alignItems: "center",
					justifyContent: "space-between",
					gap: 12,
					marginBottom: 4,
				}}
			>
				<h2
					style={{
						fontSize: 16,
						fontWeight: 600,
						color: "hsl(var(--content-primary))",
						margin: 0,
					}}
				>
					Partisipasi
				</h2>
				{!isLoading && data && totalPemilih > 0 && (
					<span
						style={{
							fontSize: 12.5,
							color: "hsl(var(--content-secondary))",
							whiteSpace: "nowrap",
						}}
					>
						{lengkapCount} dari {totalPemilih} pegawai lengkap
					</span>
				)}
			</div>

			{!isLoading && data && (
				<div className={FADE_IN}>
					{/* Bar progres partisipasi agregat */}
					<div
						style={{
							marginTop: 10,
							marginBottom: 14,
							height: 6,
							borderRadius: 9999,
							background: "hsl(var(--border-subtle))",
							overflow: "hidden",
						}}
					>
						<div
							className="t-bar-grow"
							style={{
								height: "100%",
								width: `${totalPemilih > 0 ? (lengkapCount / totalPemilih) * 100 : 0}%`,
								background: SUCCESS,
								borderRadius: 9999,
								transition: "width var(--motion-duration-base) var(--motion-ease-out)",
							}}
						/>
					</div>

					{/* Filter toggle */}
					<label
						className="text-sm"
						style={{
							display: "inline-flex",
							alignItems: "center",
							gap: 8,
							color: "hsl(var(--content-secondary))",
							cursor: "pointer",
							userSelect: "none",
							marginBottom: 12,
						}}
					>
						<Checkbox
							checked={hanyaBelum}
							onCheckedChange={(checked) => setHanyaBelum(checked === true)}
						/>
						Tampilkan yang belum lengkap saja
					</label>
				</div>
			)}

			{isLoading ? (
				<div className="t-skel t-skel--card" style={{ marginTop: 12 }} />
			) : !data || sudahLengkap ? (
				<div className="t-empty" style={{ marginTop: 12, padding: "24px 0" }}>
					Semua pegawai sudah mengisi seluruh kategori.
				</div>
			) : baris.length === 0 ? (
				<div className="t-empty" style={{ marginTop: 12, padding: "24px 0" }}>
					Tidak ada pegawai yang perlu diingatkan.
				</div>
			) : (
				<Table className="t-mtable">
					<TableHeader>
						<TableRow>
							<TableHead>Nama</TableHead>
							<TableHead style={{ width: 140 }}>Progres</TableHead>
							<TableHead>Kategori yang belum</TableHead>
							<TableHead style={{ width: 150 }}>Nomor WA</TableHead>
						</TableRow>
					</TableHeader>
					<TableBody>
						{baris.map((b) => {
							const total = data?.totalKategori ?? 0;
							const belumDipenuhi = b.sudah < total;
							return (
								<TableRow key={b.pegawaiId}>
									<TableCell style={{ fontWeight: 500 }}>{b.nama}</TableCell>
									<TableCell>
										<span
											style={{
												display: "inline-flex",
												alignItems: "center",
												gap: 7,
												fontSize: 13,
												color: belumDipenuhi
													? "hsl(var(--content-secondary))"
													: SUCCESS,
												fontWeight: belumDipenuhi ? 500 : 600,
											}}
										>
											{b.sudah} / {total}
										</span>
									</TableCell>
									<TableCell
										style={{
											fontSize: 12.5,
											color: b.kategoriBelum.length ? WARNING : SUCCESS,
										}}
									>
										{b.kategoriBelum.join(", ") || "—"}
									</TableCell>
									<TableCell
										style={{
											fontSize: 12.5,
											color: "hsl(var(--content-secondary))",
										}}
									>
										{b.nomorWa ?? "—"}
									</TableCell>
								</TableRow>
							);
						})}
					</TableBody>
				</Table>
			)}
		</section>
	);
}

import { readFile } from "node:fs/promises";
import path from "node:path";

import { ImageResponse } from "next/og";

import { resolveResolveShareTokenUseCase } from "@/application/composition/voting";
import { isOk } from "@/shared-kernel/result";

export const runtime = "nodejs";
export const alt = "Voting Pegawai — Suaraku BPS Provinsi Kalimantan Utara";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

type Props = {
	params: Promise<{ token: string }>;
};

// Logo wordmark di-render sebagai data URI PNG agar Satori (yang tidak
// mendukung SVG) bisa menampilkannya tanpa fetch jaringan saat render.
async function loadLogo(): Promise<string> {
	try {
		const buf = await readFile(
			path.join(process.cwd(), "public", "suaraku-og.png"),
		);
		return `data:image/png;base64,${buf.toString("base64")}`;
	} catch {
		return "";
	}
}

export default async function Image({ params }: Props) {
	const { token } = await params;
	const result = await resolveResolveShareTokenUseCase().execute(token);
	const logoSrc = await loadLogo();

	const judul = isOk(result) ? result.value.judul : "Voting Pegawai";
	const deskripsi =
		isOk(result) && result.value.deskripsi
			? result.value.deskripsi
			: "Berikan suara Anda untuk pemilihan penghargaan pegawai di lingkungan BPS Provinsi Kalimantan Utara.";
	const jumlahKategori = isOk(result) ? result.value.jumlahKategori : 1;

	return new ImageResponse(
		(
			<div
				style={{
					height: "100%",
					width: "100%",
					display: "flex",
					flexDirection: "column",
					justifyContent: "space-between",
					backgroundColor: "#090d16",
					backgroundImage:
						"radial-gradient(circle at 25% 15%, rgba(37, 99, 235, 0.25) 0%, transparent 50%), radial-gradient(circle at 85% 85%, rgba(147, 51, 234, 0.2) 0%, transparent 50%)",
					padding: "60px 70px",
					fontFamily: "sans-serif",
					color: "#ffffff",
				}}
			>
				{/* Top bar: Brand & Tag */}
				<div
					style={{
						display: "flex",
						alignItems: "center",
						justifyContent: "space-between",
					}}
				>
					<div
						style={{
							display: "flex",
							alignItems: "center",
							gap: 16,
						}}
					>
						{logoSrc ? (
							<img
								src={logoSrc}
								width={132}
								height={64}
								style={{
									display: "block",
									objectFit: "contain",
								}}
							/>
						) : (
							<div style={{ display: "flex", flexDirection: "column" }}>
								<span
									style={{
										fontSize: 22,
										fontWeight: 800,
										letterSpacing: "-0.02em",
										color: "#ffffff",
									}}
								>
									SUARAKU
								</span>
								<span
									style={{
										fontSize: 13,
										fontWeight: 600,
										letterSpacing: "0.08em",
										textTransform: "uppercase",
										color: "#94a3b8",
									}}
								>
									BPS Provinsi Kalimantan Utara
								</span>
							</div>
						)}
					</div>

					<div
						style={{
							display: "flex",
							alignItems: "center",
							gap: 8,
							padding: "8px 18px",
							borderRadius: 9999,
							background: "rgba(37, 99, 235, 0.18)",
							border: "1px solid rgba(59, 130, 246, 0.4)",
							color: "#60a5fa",
							fontSize: 14,
							fontWeight: 700,
							letterSpacing: "0.05em",
							textTransform: "uppercase",
						}}
					>
						<span>🗳️</span>
						<span>Voting Penghargaan</span>
					</div>
				</div>

				{/* Center: Title & Description */}
				<div
					style={{
						display: "flex",
						flexDirection: "column",
						gap: 16,
						maxWidth: 1060,
					}}
				>
					<div
						style={{
							fontSize: 52,
							fontWeight: 800,
							lineHeight: 1.15,
							color: "#ffffff",
							letterSpacing: "-0.03em",
							overflow: "hidden",
							textOverflow: "ellipsis",
							display: "-webkit-box",
							WebkitLineClamp: 2,
							WebkitBoxOrient: "vertical",
						}}
					>
						{judul}
					</div>
					<div
						style={{
							fontSize: 24,
							color: "#94a3b8",
							lineHeight: 1.4,
							fontWeight: 400,
							overflow: "hidden",
							textOverflow: "ellipsis",
							display: "-webkit-box",
							WebkitLineClamp: 2,
							WebkitBoxOrient: "vertical",
						}}
					>
						{deskripsi}
					</div>
				</div>

				{/* Bottom bar: Details & CTA */}
				<div
					style={{
						display: "flex",
						alignItems: "center",
						justifyContent: "space-between",
						paddingTop: 24,
						borderTop: "1px solid rgba(255, 255, 255, 0.1)",
					}}
				>
					<div
						style={{
							display: "flex",
							alignItems: "center",
							gap: 24,
							fontSize: 16,
							color: "#cbd5e1",
							fontWeight: 600,
						}}
					>
						<span>🏆 {jumlahKategori} Kategori Penghargaan</span>
						<span>🔒 Suara Rahasia &amp; Aman</span>
					</div>

					<div
						style={{
							display: "flex",
							alignItems: "center",
							gap: 10,
							padding: "12px 24px",
							borderRadius: 12,
							background: "#ffffff",
							color: "#0f172a",
							fontSize: 16,
							fontWeight: 700,
						}}
					>
						<span>Buka untuk Memilih</span>
						<span>→</span>
					</div>
				</div>
			</div>
		),
		{
			...size,
		},
	);
}

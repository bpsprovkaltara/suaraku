import type { Metadata } from "next";
import { notFound } from "next/navigation";

import { resolveResolveShareTokenUseCase } from "@/application/composition/voting";
import { auth } from "@/infrastructure/auth/auth";
import { isOk } from "@/shared-kernel/result";

import { ClientRedirect } from "./client-redirect";

type Props = {
	params: Promise<{ token: string }>;
};

export async function generateMetadata({ params }: Props): Promise<Metadata> {
	const { token } = await params;
	const result = await resolveResolveShareTokenUseCase().execute(token);

	if (!isOk(result)) {
		return {
			title: "Voting Tidak Ditemukan",
			description:
				"Tautan voting yang Anda buka tidak valid atau sudah tidak tersedia.",
		};
	}

	const v = result.value;
	const title = `${v.judul} — Voting Pegawai`;
	const description =
		v.deskripsi ||
		"Ikuti pemilihan penghargaan pegawai di lingkungan BPS Provinsi Kalimantan Utara.";

	return {
		title,
		description,
		openGraph: {
			title,
			description,
			url: `/v/s/${token}`,
			siteName: "Suaraku BPS Provinsi Kalimantan Utara",
			type: "website",
		},
		twitter: {
			card: "summary_large_image",
			title,
			description,
		},
	};
}

export default async function ShareVotingPage({ params }: Props) {
	const { token } = await params;
	const result = await resolveResolveShareTokenUseCase().execute(token);

	if (!isOk(result)) {
		notFound();
	}

	const session = await auth();
	const targetUrl = session?.user
		? `/voting/${result.value.id}`
		: `/login?next=${encodeURIComponent(`/v/s/${token}`)}`;

	return (
		<div
			style={{
				minHeight: "100vh",
				display: "flex",
				flexDirection: "column",
				alignItems: "center",
				justifyContent: "center",
				padding: 24,
				background: "hsl(var(--surface-sunken))",
				color: "hsl(var(--content-primary))",
				fontFamily: "var(--font-sans)",
				textAlign: "center",
			}}
		>
			{/* Meta refresh untuk fallback redirect cepat pada peramban non-JS */}
			<meta httpEquiv="refresh" content={`0;url=${targetUrl}`} />
			<ClientRedirect targetUrl={targetUrl} />

			<div
				style={{
					maxWidth: 420,
					width: "100%",
					padding: "28px 24px",
					borderRadius: "var(--radius-lg)",
					background: "hsl(var(--surface-raised))",
					border: "1px solid hsl(var(--border-subtle))",
					boxShadow: "0 4px 16px rgba(0,0,0,0.06)",
				}}
			>
				<div
					style={{
						fontSize: 16,
						fontWeight: 700,
						marginBottom: 6,
						color: "hsl(var(--content-primary))",
					}}
				>
					{result.value.judul}
				</div>
				<p
					style={{
						fontSize: 13,
						color: "hsl(var(--content-secondary))",
						marginBottom: 18,
						lineHeight: 1.5,
					}}
				>
					Mengarahkan ke halaman voting...
				</p>
				<a
					href={targetUrl}
					style={{
						display: "inline-block",
						fontSize: 13,
						fontWeight: 600,
						color: "hsl(var(--brand-primary))",
						textDecoration: "underline",
					}}
				>
					Klik di sini jika tidak berpindah otomatis
				</a>
			</div>
		</div>
	);
}

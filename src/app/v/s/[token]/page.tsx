import type { Metadata } from "next";
import { headers } from "next/headers";
import { notFound } from "next/navigation";

import { resolveResolveShareTokenUseCase } from "@/application/composition/voting";
import { auth } from "@/infrastructure/auth/auth";
import { isOk } from "@/shared-kernel/result";

import { ClientRedirect } from "./client-redirect";

type Props = {
	params: Promise<{ token: string }>;
};

function envBaseUrl(): URL {
	const raw =
		process.env.APP_PUBLIC_URL ??
		process.env.NEXTAUTH_URL ??
		"http://localhost:3003";
	try {
		return new URL(raw);
	} catch {
		return new URL("http://localhost:3003");
	}
}

// Pilih asal absolut untuk og:image/og:url. Utamakan asal request aktual
// (header x-forwarded-* yang dipasang reverse proxy) sehingga tautan yang
// dibagikan ke WhatsApp memuat gambar dari domain yang sama dengan yang di-share,
// tanpa bergantung pada APP_PUBLIC_URL yang mungkin menunjuk host internal.
async function requestBaseUrl(): Promise<URL> {
	try {
		const h = await headers();
		const host = h.get("x-forwarded-host") ?? h.get("host");
		if (host) {
			const proto = h.get("x-forwarded-proto") ?? "https";
			return new URL(`${proto}://${host}`);
		}
	} catch {
		// headers() tidak tersedia (mis. saat diuji unit) — pakai env.
	}
	return envBaseUrl();
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
	const { token } = await params;
	const result = await resolveResolveShareTokenUseCase().execute(token);
	const baseUrl = await requestBaseUrl();

	if (!isOk(result)) {
		return {
			metadataBase: baseUrl,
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
	const imageUrl = new URL(`/v/s/${token}/opengraph-image`, baseUrl).toString();

	return {
		metadataBase: baseUrl,
		title,
		description,
		openGraph: {
			title,
			description,
			url: new URL(`/v/s/${token}`, baseUrl).toString(),
			siteName: "Suaraku BPS Provinsi Kalimantan Utara",
			type: "website",
			images: [
				{
					url: imageUrl,
					width: 1200,
					height: 630,
					type: "image/png",
					alt: "Voting Pegawai — Suaraku BPS Provinsi Kalimantan Utara",
				},
			],
		},
		twitter: {
			card: "summary_large_image",
			title,
			description,
			images: [imageUrl],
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

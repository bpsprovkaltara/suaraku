"use client";

import Link from "next/link";
import { useState } from "react";

import {
	Button,
	PageHeader,
	StatusBadge,
	useToast,
} from "@bpsprovkaltara/design-system";

import { Icon } from "@/presentation/components/icon";
import { ListSkeleton } from "@/presentation/components/skeleton";
import { StaggerItem, StaggerList } from "@/presentation/components/fade-in";
import {
	useVotingList,
	type VotingRingkasDTO,
} from "@/presentation/hooks/use-voting";

import { VotingFormDrawer } from "./voting-form-drawer";

const STATUS_META: Record<
	VotingRingkasDTO["status"],
	{ label: string; tone: string; dot: string }
> = {
	TERJADWAL: {
		label: "Terjadwal",
		tone: "38 92% 50%",
		dot: "hsl(var(--feedback-warning))",
	},
	BERLANGSUNG: {
		label: "Berlangsung",
		tone: "142 71% 45%",
		dot: "hsl(var(--feedback-success))",
	},
	SELESAI: {
		label: "Selesai",
		tone: "220 9% 46%",
		dot: "hsl(var(--content-tertiary))",
	},
};

function rentang(mulai: string, berakhir: string): string {
	const f = (iso: string) =>
		new Date(iso).toLocaleDateString("id-ID", {
			day: "numeric",
			month: "short",
			year: "numeric",
		});
	return `${f(mulai)} – ${f(berakhir)}`;
}

export function VotingList({ isSuperadmin }: { isSuperadmin: boolean }) {
	const { data, isLoading } = useVotingList();
	const [drawerOpen, setDrawerOpen] = useState(false);
	const { toast } = useToast();

	async function onShare(v: VotingRingkasDTO) {
		const url = `${window.location.origin}/v/s/${v.shareToken}`;
		try {
			await navigator.clipboard.writeText(url);
			toast({ title: "Tautan voting disalin" });
		} catch {
			toast({ title: "Gagal menyalin tautan", description: url });
		}
	}

	return (
		<div>
			<div className="mb-[22px]">
				<PageHeader
					title="Voting Pegawai"
					description="Pemilihan penghargaan pegawai per kategori."
					action={
						isSuperadmin ? (
							<Button onClick={() => setDrawerOpen(true)}>
								<Icon name="plus" size={16} /> Buat Voting
							</Button>
						) : undefined
					}
				/>
			</div>

			{isLoading ? (
				<ListSkeleton />
			) : !data || data.length === 0 ? (
				<div className="t-empty">
					<div className="t-empty__ico">
						<Icon name="award" size={26} />
					</div>
					<div className="t-empty__title">Belum ada voting</div>
					<div className="t-empty__sub">
						{isSuperadmin
							? "Buat event voting pertama untuk pegawai."
							: "Event voting akan muncul di sini saat dibuka."}
					</div>
				</div>
			) : (
				<StaggerList className="t-tklist">
					{data.map((v) => {
						const meta = STATUS_META[v.status];
						return (
							<StaggerItem key={v.id}>
								<div className="t-tkcard" style={{ position: "relative" }}>
									<div className="t-tkcard__main">
										<div className="t-tkcard__title" style={{ margin: "0 0 7px" }}>
											{v.judul}
										</div>
									<div className="t-tkcard__meta">
										<StatusBadge
											tone={meta.tone}
											className="gap-1.5 px-2 py-0.5 text-[11px]"
										>
											{v.status === "BERLANGSUNG" && (
												<span
													style={{
														width: 6,
														height: 6,
														borderRadius: "50%",
														background: meta.dot,
													}}
												/>
											)}
											{meta.label}
										</StatusBadge>
										<span style={{ fontSize: 12.5, color: "hsl(var(--content-tertiary))" }}>
											{rentang(v.mulaiPada, v.berakhirPada)} · {v.jumlahKategori} kategori
										</span>
									</div>
									{v.status === "SELESAI" &&
										v.pemenang !== undefined &&
										(v.pemenang.length > 0 ? (
											<div
												style={{
													display: "flex",
													flexWrap: "wrap",
													gap: 6,
													marginTop: 9,
												}}
											>
												{v.pemenang.slice(0, 2).map((p, idx) => (
													<span
														key={idx}
														style={{
															display: "inline-flex",
															alignItems: "center",
															gap: 5,
															fontSize: 11.5,
															fontWeight: 600,
															padding: "3px 9px",
															borderRadius: 9999,
															background: "hsl(var(--feedback-success) / .1)",
															color: "hsl(var(--feedback-success))",
															maxWidth: 220,
														}}
													>
														<Icon name="award" size={12} style={{ flexShrink: 0 }} />
														<span
															style={{
																overflow: "hidden",
																textOverflow: "ellipsis",
																whiteSpace: "nowrap",
															}}
														>
															{p.nama}
														</span>
													</span>
												))}
												{v.pemenang.length > 2 && (
													<span
														style={{
															fontSize: 11.5,
															color: "hsl(var(--content-tertiary))",
															alignSelf: "center",
														}}
													>
														+{v.pemenang.length - 2}
													</span>
												)}
											</div>
										) : (
											<div
												style={{
													marginTop: 9,
													fontSize: 11.5,
													color: "hsl(var(--content-tertiary))",
												}}
											>
												Tidak ada suara masuk
											</div>
										))}
								</div>
									<div
										style={{
											display: "flex",
											flexDirection: "column",
											alignItems: "flex-end",
											gap: 8,
										}}
									>
										<button
											type="button"
											onClick={() => onShare(v)}
											aria-label={`Bagikan tautan ${v.judul}`}
											className="t-issrow__share"
										>
											<Icon name="share" size={16} />
										</button>
										<Icon
											name="chevronRight"
											size={16}
											style={{ color: "hsl(var(--content-tertiary))" }}
										/>
									</div>
									{/* Overlay link — seluruh card dapat diklik untuk membuka detail,
										sementara tombol share (z-index lebih tinggi) tetap aktif di atasnya. */}
									<Link
										href={`/voting/${v.id}`}
										aria-label={`Buka ${v.judul}`}
										style={{ position: "absolute", inset: 0 }}
									/>
								</div>
							</StaggerItem>
						);
					})}
				</StaggerList>
			)}

			{drawerOpen && <VotingFormDrawer onClose={() => setDrawerOpen(false)} />}
		</div>
	);
}

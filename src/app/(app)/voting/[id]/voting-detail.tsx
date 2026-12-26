"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";

import { Button } from "@/presentation/components/ui/button";
import { ConfirmDialog } from "@/presentation/components/ui/confirm-action-dialog";
import { Input } from "@/presentation/components/ui/input";
import {
	Select,
	SelectContent,
	SelectItem,
	SelectTrigger,
	SelectValue,
} from "@/presentation/components/ui/select";
import {
	Tabs,
	TabsContent,
	TabsList,
	TabsTrigger,
} from "@/presentation/components/ui/tabs";
import { useToast } from "@/presentation/hooks/use-toast";

import type { VotingStatus } from "@/core/use-cases/voting/voting-status";
import { Avatar } from "@/presentation/components/ticket-atoms";
import { Icon } from "@/presentation/components/icon";
import { Modal, ModalActions } from "@/presentation/components/modal";
import {
	useCastBallot,
	useDeleteVoting,
	useForceCloseVoting,
	useVoting,
} from "@/presentation/hooks/use-voting";
import type { VotingDetailDTO } from "@/presentation/hooks/use-voting";
import { useSetBreadcrumbDetail } from "@/presentation/providers/breadcrumb-detail-provider";
import { ApiClientError } from "@/presentation/lib/api-client";

import { PartisipasiPanel } from "./partisipasi-panel";
import { VotingFormDrawer } from "../voting-form-drawer";
import { FADE_IN } from "@/presentation/lib/motion-classes";

const DANGER = "hsl(var(--feedback-danger))";
const BRAND = "hsl(var(--brand-primary))";
const SUCCESS = "hsl(var(--feedback-success))";

export type KategoriTabRingkas = {
	id: string;
	pilihanSaya: string[];
};

/**
 * Menentukan kategori yang aktif saat data voting termuat. Saat SELESAI
 * default ke kategori pertama; saat lainnya, ke kategori pertama yang belum
 * dipilih (fallback kategori pertama). Diekspor supaya dapat diuji tanpa
 * render komponen (lihat tests/voting-detail-kategori-tab.test.ts).
 */
export function kategoriTabAwal(
	kategori: KategoriTabRingkas[],
	status: VotingStatus,
): string {
	if (kategori.length === 0) return "";
	if (status === "SELESAI") return kategori[0]!.id;
	const firstUnvoted = kategori.find((k) => k.pilihanSaya.length === 0);
	return (firstUnvoted ?? kategori[0])!.id;
}

/**
 * Kategori belum-dipilih berikutnya, mengecualikan kategori tertentu.
 * Mengembalikan null bila tak ada lagi yang belum dipilih.
 */
export function kategoriTabBerikutnya(
	kategori: KategoriTabRingkas[],
	kategoriId: string,
): string | null {
	const next = kategori.find(
		(k) => k.id !== kategoriId && k.pilihanSaya.length === 0,
	);
	return next?.id ?? null;
}

function rentang(mulai: string, berakhir: string): string {
	const f = (iso: string) =>
		new Date(iso).toLocaleDateString("id-ID", {
			day: "numeric",
			month: "short",
			year: "numeric",
		});
	return `${f(mulai)} – ${f(berakhir)}`;
}

function inisialDari(nama: string): string {
	const parts = nama.trim().split(/\s+/);
	if (parts.length === 0 || !parts[0]) return "?";
	if (parts.length === 1) return parts[0]!.slice(0, 2).toUpperCase();
	return (parts[0]![0]! + parts[parts.length - 1]![0]!).toUpperCase();
}

export function VotingDetail({
	votingId,
	isSuperadmin,
}: {
	votingId: string;
	isSuperadmin: boolean;
}) {
	const { data, isLoading } = useVoting(votingId);
	const castBallot = useCastBallot(votingId);
	const forceClose = useForceCloseVoting(votingId);
	const deleteVoting = useDeleteVoting();
	const router = useRouter();
	const { toast } = useToast();
	useSetBreadcrumbDetail(data?.judul ?? null);

	const [pilihan, setPilihan] = useState<Record<string, string[]>>({});
	const [searchQuery, setSearchQuery] = useState<Record<string, string>>({});
	const [showForceCloseModal, setShowForceCloseModal] = useState(false);
	const [showEditDrawer, setShowEditDrawer] = useState(false);
	const [showDeleteModal, setShowDeleteModal] = useState(false);
	const [activeTab, setActiveTab] = useState("");
	const [showRingkasanHasil, setShowRingkasanHasil] = useState(false);
	const [pendingVote, setPendingVote] = useState<{
		kategoriId: string;
		kategoriLabel: string;
		kandidatId: string;
		kandidatNama: string;
		kandidatFoto: string | null;
		previousNama: string | null;
		maxPilih: number;
	} | null>(null);
	const [prevData, setPrevData] = useState<VotingDetailDTO | null>(null);
	const [isMobile, setIsMobile] = useState(false);

	useEffect(() => {
		const checkMobile = () => setIsMobile(window.innerWidth < 640);
		checkMobile();
		window.addEventListener("resize", checkMobile);
		return () => window.removeEventListener("resize", checkMobile);
	}, []);

	// Sinkronisasi state lokal saat data voting berubah (muat awal maupun refetch
	// setelah kirim). Render-time adjust avoid setState-in-effect.
	if (data && data !== prevData) {
		setPrevData(data);
		setPilihan(
			Object.fromEntries(data.kategori.map((k) => [k.id, k.pilihanSaya])),
		);
		setActiveTab(kategoriTabAwal(data.kategori, data.status));
	}

	if (isLoading) {
		return (
			<div className="t-pagehead">
				<div className="t-skel t-skel--card" style={{ marginBottom: 12 }} />
				<div className="t-skel t-skel--card" />
			</div>
		);
	}
	if (!data) return <div className="t-empty">Voting tidak ditemukan.</div>;

	const bisaMemilih = data.status === "BERLANGSUNG";

	const semuaKategoriSah = data.kategori.every((k) => {
		const d = pilihan[k.id] ?? [];
		return d.length >= k.minPilih && d.length <= k.maxPilih;
	});

	function commitToggle(kategoriId: string, kandidatId: string, maxPilih: number) {
		setPilihan((prev) => {
			const kini = prev[kategoriId] ?? [];
			if (kini.includes(kandidatId)) {
				return {
					...prev,
					[kategoriId]: kini.filter((id) => id !== kandidatId),
				};
			}
			// Saat maxPilih 1, memilih nama lain menggantikan yang sebelumnya.
			if (maxPilih === 1) return { ...prev, [kategoriId]: [kandidatId] };
			if (kini.length >= maxPilih) return prev;
			return { ...prev, [kategoriId]: [...kini, kandidatId] };
		});
	}

	function requestToggle(
		k: { id: string; label: string; maxPilih: number; kandidat: { id: string; nama: string; foto: string | null }[] },
		c: { id: string; nama: string; foto: string | null },
	) {
		const kini = pilihan[k.id] ?? [];
		if (kini.includes(c.id)) {
			// Batalin pilihan sendiri — bukan "ganti/pilih baru", gak perlu konfirmasi.
			commitToggle(k.id, c.id, k.maxPilih);
			return;
		}
		if (k.maxPilih > 1 && kini.length >= k.maxPilih) return;
		const previousNama =
			k.maxPilih === 1 && kini.length > 0
				? (k.kandidat.find((x) => x.id === kini[0])?.nama ?? null)
				: null;
		setPendingVote({
			kategoriId: k.id,
			kategoriLabel: k.label,
			kandidatId: c.id,
			kandidatNama: c.nama,
			kandidatFoto: c.foto,
			previousNama,
			maxPilih: k.maxPilih,
		});
	}

	async function kirim() {
		if (!data) return;
		try {
			for (const k of data.kategori) {
				await castBallot.mutateAsync({
					kategoriId: k.id,
					kandidatIds: pilihan[k.id] ?? [],
				});
			}
			toast({ title: "Pilihan dikirim" });
		} catch (e) {
			toast({
				title: "Gagal mengirim pilihan",
				description:
					e instanceof ApiClientError
						? e.message
						: "Terjadi kesalahan saat mengirim pilihan.",
			});
		}
	}

	return (
		<div className={FADE_IN}>
			<div className="t-pagehead t-vthead">
				<div
					style={{
						display: "flex",
						alignItems: "flex-start",
						justifyContent: "space-between",
						marginBottom: 6,
						flexWrap: "wrap",
						gap: 8,
					}}
				>
					<h1 style={{ color: "hsl(var(--content-accent))", flex: 1, minWidth: 0, margin: 0 }}>{data.judul}</h1>
					{isSuperadmin && (
						<div style={{ display: "flex", gap: 8, flexWrap: "wrap", flexShrink: 0 }}>
							<Button
								variant="outline"
								size="sm"
								onClick={() => setShowEditDrawer(true)}
							>
								<Icon name="edit" size={14} /> Edit
							</Button>
							<Button
								variant="outline"
								size="sm"
								onClick={() => setShowDeleteModal(true)}
								style={{
									color: DANGER,
									borderColor: "hsl(var(--feedback-danger) / .3)",
								}}
							>
								<Icon name="trash" size={14} /> Hapus
							</Button>
							{data.status === "BERLANGSUNG" && (
								<Button
									variant="outline"
									size="sm"
									onClick={() => setShowForceCloseModal(true)}
									disabled={forceClose.isPending}
									style={{
										color: DANGER,
										borderColor: "hsl(var(--feedback-danger) / .3)",
									}}
								>
									<Icon name="alert" size={14} /> Tutup Paksa
								</Button>
							)}
						</div>
					)}
				</div>
				{data.deskripsi && <p className="t-vthead__desc">{data.deskripsi}</p>}
				<div className="t-vthead__meta">
					<div className="t-vthead__meta-item">
						<Icon name="calendar" size={14} />
						<span>{rentang(data.mulaiPada, data.berakhirPada)}</span>
					</div>
					<div className="t-vthead__meta-item">
						<Icon name="tag" size={14} />
						<span>{data.kategori.length} kategori</span>
					</div>
					{data.status === "SELESAI" &&
						data.jumlahPemilih !== undefined &&
						data.totalPemilih !== undefined && (
							<div className="t-vthead__meta-item">
								<Icon name="users" size={14} />
								<span>
									{data.totalPemilih > 0
										? `${data.jumlahPemilih} dari ${data.totalPemilih} pegawai memberikan suara`
										: "Belum ada pegawai yang bisa memberikan suara"}
								</span>
							</div>
						)}
					{data.status === "SELESAI" && data.kategori.length > 1 && (
						<Button
							variant="ghost"
							size="sm"
							onClick={() => setShowRingkasanHasil((v) => !v)}
							aria-pressed={showRingkasanHasil}
						>
							<Icon name="award" size={14} />{" "}
							{showRingkasanHasil ? "Lihat per kategori" : "Lihat semua hasil"}
						</Button>
					)}
				</div>
			</div>

			{data.status === "SELESAI" && showRingkasanHasil && data.kategori.length > 1 ? (
				<div style={{ marginTop: 14, display: "flex", flexDirection: "column", gap: 10 }}>
					{data.kategori.map((k, idx) => {
						const pemenang =
							k.hasil?.filter((h) => h.pemenang).map((h) => h.nama).join(", ") ?? null;
						return (
							<button
								key={k.id}
								type="button"
								onClick={() => {
									setActiveTab(k.id);
									setShowRingkasanHasil(false);
								}}
								style={{
									display: "flex",
									alignItems: "center",
									gap: 12,
									padding: "12px 14px",
									border: "1px solid hsl(var(--border-subtle))",
									borderRadius: "var(--radius-lg)",
									background: "hsl(var(--surface-raised))",
									cursor: "pointer",
									textAlign: "left",
									fontFamily: "inherit",
									width: "100%",
								}}
							>
								<span className="t-vtkat__idx">
									{String(idx + 1).padStart(2, "0")}
								</span>
								<div style={{ flex: 1, minWidth: 0 }}>
									<div
										style={{
											fontSize: 14,
											fontWeight: 600,
											color: "hsl(var(--content-primary))",
										}}
									>
										{k.label}
									</div>
									<div
										style={{
											display: "flex",
											alignItems: "center",
											gap: 6,
											marginTop: 5,
										}}
									>
										<Icon
											name="award"
											size={13}
											style={{
												color: pemenang ? SUCCESS : "hsl(var(--content-tertiary))",
												flexShrink: 0,
											}}
										/>
										<span
											style={{
												overflow: "hidden",
												textOverflow: "ellipsis",
												whiteSpace: "nowrap",
												fontSize: 13,
												color: pemenang
													? "hsl(var(--content-primary))"
													: "hsl(var(--content-tertiary))",
											}}
										>
											{pemenang ?? "Belum ada hasil"}
										</span>
									</div>
								</div>
								<Icon
									name="chevronRight"
									size={16}
									style={{ color: "hsl(var(--content-tertiary))", flexShrink: 0 }}
								/>
							</button>
						);
					})}
				</div>
) : (
		<Tabs value={activeTab} onValueChange={setActiveTab}>
			<div
				style={{
					display: "flex",
					alignItems: "center",
					justifyContent: "space-between",
					gap: 12,
					marginBottom: 8,
					flexWrap: "wrap",
				}}
			>
				{isMobile ? (
					<Select
						value={activeTab}
						onValueChange={setActiveTab}
						aria-label="Pilih kategori"
					>
						<SelectTrigger style={{ width: "100%", minWidth: 0 }}>
							<SelectValue placeholder="Pilih kategori..." />
						</SelectTrigger>
						<SelectContent>
							{data.kategori.map((k, idx) => {
								const dipilih = pilihan[k.id] ?? [];
								const sudahDipilih = dipilih.length > 0;
								return (
									<SelectItem key={k.id} value={k.id}>
										<span style={{ display: "inline-flex", alignItems: "center", gap: 7 }}>
											<span>{`Kategori ${idx + 1}`}</span>
											{data.status === "SELESAI" &&
											!!k.hasil?.some((h) => h.pemenang) ? (
												<Icon name="award" size={14} style={{ color: SUCCESS }} />
											) : data.status === "BERLANGSUNG" ? (
												<span
													style={{
														width: 8,
														height: 8,
														borderRadius: "50%",
														background: sudahDipilih ? SUCCESS : "transparent",
														border: sudahDipilih
															? "none"
															: "1.5px solid hsl(var(--content-tertiary))",
													}}
												/>
											) : null}
										</span>
									</SelectItem>
								);
							})}
						</SelectContent>
					</Select>
				) : (
					<TabsList
						style={{
							display: "inline-flex",
							gap: 8,
						}}
					>
						{data.kategori.map((k, idx) => {
							const dipilih = pilihan[k.id] ?? [];
							const sudahDipilih = dipilih.length > 0;
							const adaPemenang =
								data.status === "SELESAI" && !!k.hasil?.some((h) => h.pemenang);
							return (
								<TabsTrigger
									key={k.id}
									value={k.id}
									style={{
										display: "inline-flex",
										alignItems: "center",
										gap: 7,
										whiteSpace: "nowrap",
										flexShrink: 0,
									}}
								>
									<span>{`Kategori ${idx + 1}`}</span>
									{adaPemenang ? (
										<Icon
											name="award"
											size={14}
											style={{ color: SUCCESS, flexShrink: 0 }}
										/>
									) : data.status === "BERLANGSUNG" ? (
										<span
											style={{
												width: 8,
												height: 8,
												borderRadius: "50%",
												flexShrink: 0,
												background: sudahDipilih ? SUCCESS : "transparent",
												border: sudahDipilih
													? "none"
													: "1.5px solid hsl(var(--content-tertiary))",
											}}
										/>
									) : null}
								</TabsTrigger>
							);
						})}
					</TabsList>
				)}
				{!isSuperadmin && bisaMemilih && (
					<Button
						size="sm"
						onClick={kirim}
						loading={castBallot.isPending}
						disabled={!semuaKategoriSah || castBallot.isPending}
						title={
							semuaKategoriSah
								? "Kirim seluruh pilihan"
								: "Lengkapi seluruh kategori sebelum mengirim"
						}
						style={isMobile ? { width: "100%", marginTop: 8 } : { flexShrink: 0 }}
					>
						Kirim Pilihan
					</Button>
				)}
			</div>
				{data.kategori.map((k) => {
					const dipilih = pilihan[k.id] ?? [];
					return (
						<TabsContent
							key={k.id}
							value={k.id}
							style={{
								border: "1px solid hsl(var(--border-subtle))",
								borderRadius: "var(--radius-lg)",
								background: "hsl(var(--surface-raised))",
								padding: "16px 18px",
								marginBottom: 14,
							}}
						>
							<div
								style={{
									textAlign: "center",
									marginBottom: 4,
								}}
							>
								<span style={{ display: "inline-block", maxWidth: "100%" }}>
									<h2
										style={{
											fontSize: 16,
											fontWeight: 600,
											color: "hsl(var(--content-primary))",
											margin: 0,
										}}
									>
										{k.label}
									</h2>
									<div className="t-vtkat__accent" style={{ width: "100%" }} />
								</span>
								{k.deskripsi && (
									<p
										style={{
											fontSize: 13,
											color: "hsl(var(--content-secondary))",
											margin: "4px auto 0",
											lineHeight: 1.5,
											maxWidth: "68ch",
										}}
									>
										{k.deskripsi}
									</p>
								)}
								{!isSuperadmin && (data.status === "BERLANGSUNG" || data.status === "TERJADWAL") && (
									<div style={{ marginTop: 8 }}>
										<span className="t-vtkat__hint">
											{k.minPilih === k.maxPilih
												? `Pilih ${k.minPilih} orang`
												: `Pilih ${k.minPilih}–${k.maxPilih} orang`}
										</span>
									</div>
								)}
							</div>

						{/* Hasil saat SELESAI */}
						{data.status === "SELESAI" && k.hasil ? (
							(() => {
							const totalSuara = k.hasil!.reduce((s, h) => s + h.suara, 0);
							return (
							<ol
								style={{
									listStyle: "none",
									padding: 0,
									margin: "14px 0 0",
									display: "flex",
									flexDirection: "column",
									gap: 8,
								}}
							>
								{k.hasil.map((h, idx) => {
									const maksSuara = k.hasil?.[0]?.suara ?? 0;
									const persen = totalSuara > 0 ? (h.suara / totalSuara) * 100 : 0;
									const pilihanSaya = k.pilihanSaya.includes(h.id);
									return (
										<li
											key={h.id}
											style={{
												display: "flex",
												alignItems: "center",
												gap: 12,
												padding: "10px 12px",
												borderRadius: "var(--radius-md)",
												background: h.pemenang
													? "hsl(var(--feedback-success) / .08)"
													: "hsl(var(--surface-sunken))",
												border: h.pemenang
													? "1px solid hsl(var(--feedback-success) / .3)"
													: "1px solid transparent",
											}}
										>
											<span
												style={{
													width: 22,
													fontSize: 13,
													fontWeight: 700,
													color: h.pemenang
														? SUCCESS
														: "hsl(var(--content-tertiary))",
													textAlign: "center",
													flexShrink: 0,
												}}
											>
												{idx + 1}
											</span>
											<Avatar
												inisial={inisialDari(h.nama)}
												nama={h.nama}
												foto={h.foto}
												size={32}
											/>
											<div style={{ flex: 1, minWidth: 0 }}>
												<div
													style={{
														fontSize: 14,
														fontWeight: h.pemenang ? 600 : 500,
														color: "hsl(var(--content-primary))",
														display: "flex",
														alignItems: "center",
														gap: 8,
													}}
												>
													<span
														style={{
															overflow: "hidden",
															textOverflow: "ellipsis",
															whiteSpace: "nowrap",
														}}
													>
														{h.nama}
													</span>
													{h.pemenang && (
														<span
															style={{
																display: "inline-flex",
																alignItems: "center",
																gap: 3,
																fontSize: 10.5,
																fontWeight: 700,
																textTransform: "uppercase",
																letterSpacing: "0.04em",
																color: SUCCESS,
															}}
														>
														<Icon name="award" size={12} /> Pemenang
													</span>
													)}
													{pilihanSaya && (
														<span
															style={{
																display: "inline-flex",
																alignItems: "center",
																gap: 3,
																fontSize: 10.5,
																fontWeight: 600,
																color: BRAND,
															}}
														>
															<Icon name="check" size={12} /> Pilihan Anda
														</span>
													)}
													{!h.aktif && (
														<span
															className="t-rolebadge"
															style={{
																background: "hsl(var(--surface-sunken))",
																color: "hsl(var(--content-tertiary))",
															}}
														>
															nonaktif
														</span>
													)}
												</div>
												{/* Bar perolehan suara */}
												<div
													style={{
														marginTop: 5,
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
															width: `${maksSuara > 0 ? (h.suara / maksSuara) * 100 : 0}%`,
															background: h.pemenang ? SUCCESS : BRAND,
															borderRadius: 9999,
															transition: "width var(--motion-duration-base) var(--motion-ease-out)",
														}}
													/>
												</div>
											</div>
										<div
											style={{
												flexShrink: 0,
												minWidth: 56,
												textAlign: "right",
											}}
										>
											<div
												style={{
													fontSize: 13,
													fontWeight: 600,
													color: "hsl(var(--content-primary))",
													lineHeight: 1.2,
												}}
											>
												{h.suara} suara
											</div>
											<div
												style={{
													fontSize: 11,
													color: "hsl(var(--content-tertiary))",
													marginTop: 2,
													fontVariantNumeric: "tabular-nums",
												}}
											>
												{persen > 0 ? `${persen.toFixed(0)}%` : "—"}
											</div>
										</div>
									</li>
								);
								})}
							</ol>
							);
							})()
						) : (
							/* Kandidat saat TERJADWAL / BERLANGSUNG */
							(() => {
								const q = (searchQuery[k.id] ?? "").trim().toLowerCase();
								const kandidatTampil = q
									? k.kandidat.filter((c) =>
											[c.nama, c.unitKerja]
												.filter((s): s is string => Boolean(s))
												.some((s) => s.toLowerCase().includes(q)),
										)
									: k.kandidat;

								return (
									<>
										{/* Pencarian per-kategori — muncul saat daftar kandidat cukup panjang */}
										{k.kandidat.length > 8 && (
											<div style={{ position: "relative", marginTop: 12 }}>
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
													value={searchQuery[k.id] ?? ""}
													onChange={(e) =>
														setSearchQuery((prev) => ({
															...prev,
															[k.id]: e.target.value,
														}))
													}
													placeholder="Cari nama atau unit kerja pegawai…"
													autoComplete="off"
													style={{ paddingLeft: 30, height: 34, fontSize: 13 }}
													aria-label={`Cari kandidat di kategori ${k.label}`}
												/>
											</div>
										)}

										{kandidatTampil.length === 0 ? (
											<div
												className="t-empty"
												style={{ padding: "18px 0", marginTop: 12 }}
											>
												Tidak ada pegawai yang cocok dengan &ldquo;{searchQuery[k.id]?.trim()}&rdquo;.
											</div>
										) : (
											<div
												style={{
													display: "grid",
													gridTemplateColumns:
														"repeat(auto-fill, minmax(220px, 1fr))",
													gap: 10,
													marginTop: 14,
												}}
											>
												{kandidatTampil.map((c) => {
													const isSelected = dipilih.includes(c.id);
													return (
														<button
															key={c.id}
															type="button"
															disabled={isSuperadmin || !bisaMemilih}
															aria-pressed={isSelected}
															onClick={() => requestToggle(k, c)}
															style={{
																display: "flex",
																alignItems: "center",
																gap: 11,
																padding: "11px 13px",
																border: `1.5px solid ${
																	isSelected ? BRAND : "hsl(var(--border-default))"
																}`,
																borderRadius: "var(--radius-md)",
																background: isSelected
																	? "hsl(var(--brand-primary) / .08)"
																	: "hsl(var(--surface-raised))",
																cursor: !isSuperadmin && bisaMemilih ? "pointer" : "default",
																textAlign: "left",
																transition: "border-color 150ms, background 150ms",
																userSelect: "none",
																width: "100%",
																opacity: !isSuperadmin && bisaMemilih ? 1 : 0.85,
																fontFamily: "inherit",
															}}
														>
															<Avatar
																inisial={inisialDari(c.nama)}
																nama={c.nama}
																foto={c.foto}
																size={34}
															/>
															<div style={{ flex: 1, minWidth: 0 }}>
																<div
																	style={{
																		fontSize: 13.5,
																		fontWeight: isSelected ? 600 : 500,
																		color: isSelected
																			? BRAND
																			: "hsl(var(--content-primary))",
																		overflow: "hidden",
																		textOverflow: "ellipsis",
																		whiteSpace: "nowrap",
																	}}
																>
																	{c.nama}
																</div>
																{c.unitKerja && (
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
																		{c.unitKerja}
																	</div>
																)}
															</div>
															{!c.aktif && (
																<span
																	className="t-rolebadge"
																	style={{
																		background: "hsl(var(--surface-sunken))",
																		color: "hsl(var(--content-tertiary))",
																		flexShrink: 0,
																	}}
																>
																	nonaktif
																</span>
															)}
															{isSelected && (
																<div
																	style={{
																		width: 18,
																		height: 18,
																		borderRadius: "50%",
																		background: BRAND,
																		flexShrink: 0,
																		display: "flex",
																		alignItems: "center",
																		justifyContent: "center",
																	}}
																>
																	<Icon
																		name="check"
																		size={12}
																		style={{ color: "white" }}
																	/>
																</div>
															)}
														</button>
													);
												})}
											</div>
										)}
									</>
								);
							})()
						)}
						</TabsContent>
					);
				})}
			</Tabs>
			)}

			{isSuperadmin && <PartisipasiPanel votingId={votingId} />}

			<Modal
				open={pendingVote !== null}
				onClose={() => setPendingVote(null)}
				icon="check"
				title={pendingVote?.previousNama ? "Ganti Pilihan" : "Konfirmasi Pilihan"}
				desc={
					pendingVote
						? pendingVote.previousNama
							? `Ganti pilihan kategori "${pendingVote.kategoriLabel}" dari "${pendingVote.previousNama}" ke "${pendingVote.kandidatNama}"?`
							: `Yakin memilih "${pendingVote.kandidatNama}" untuk kategori "${pendingVote.kategoriLabel}"?`
						: ""
				}
				footer={
					<ModalActions
						cancelLabel="Batal"
						confirmLabel={pendingVote?.previousNama ? "Ya, Ganti" : "Ya, Pilih"}
						onCancel={() => setPendingVote(null)}
						onConfirm={() => {
							if (!pendingVote) return;
							commitToggle(pendingVote.kategoriId, pendingVote.kandidatId, pendingVote.maxPilih);
							setPendingVote(null);
						}}
					/>
				}
			>
				{pendingVote && (
					<div style={{ display: "flex", alignItems: "center", gap: 10 }}>
						<Avatar
							inisial={inisialDari(pendingVote.kandidatNama)}
							nama={pendingVote.kandidatNama}
							foto={pendingVote.kandidatFoto}
							size={32}
						/>
						<span style={{ fontSize: 13.5, color: "hsl(var(--content-secondary))" }}>
							{pendingVote.kandidatNama}
						</span>
					</div>
				)}
			</Modal>

			<Modal
				open={showForceCloseModal}
				onClose={() => setShowForceCloseModal(false)}
				icon="alert"
				title="Tutup Paksa Voting"
				desc={`Yakin ingin menutup voting "${data.judul}" sekarang? Status akan langsung menjadi Selesai dan hasil suara akan langsung dibuka.`}
				footer={
					<ModalActions
						cancelLabel="Batal"
						confirmLabel="Ya, Tutup Sekarang"
						destructive
						busy={forceClose.isPending}
						onCancel={() => setShowForceCloseModal(false)}
						onConfirm={async () => {
							try {
								await forceClose.mutateAsync();
								setShowForceCloseModal(false);
								toast({ title: "Voting berhasil ditutup paksa" });
							} catch (e) {
								toast({
									title: "Gagal menutup voting",
									description:
										e instanceof ApiClientError
											? e.message
											: "Terjadi kesalahan saat menutup voting.",
								});
							}
						}}
					/>
				}
			>
				<div style={{ fontSize: 13, color: "hsl(var(--content-secondary))" }}>
					Tindakan ini permanen. Pegawai tidak dapat mengirim atau mengubah suara lagi setelah voting ditutup.
				</div>
			</Modal>

			{showEditDrawer && (
				<VotingFormDrawer voting={data} onClose={() => setShowEditDrawer(false)} />
			)}

			<ConfirmDialog
				open={showDeleteModal}
				onOpenChange={(open) => {
					if (!open) setShowDeleteModal(false);
				}}
				variant="destructive"
				showReason={false}
				title="Hapus Voting"
				confirmLabel="Ya, Hapus"
				busy={deleteVoting.isPending}
				onConfirm={async () => {
					try {
						await deleteVoting.mutateAsync(data.id);
						toast({ title: "Voting berhasil dihapus" });
						router.push("/voting");
						return true;
					} catch (e) {
						toast({
							title: "Gagal menghapus voting",
							description:
								e instanceof ApiClientError
									? e.message
									: "Terjadi kesalahan saat menghapus voting.",
						});
						return false;
					}
				}}
				description={`Yakin ingin menghapus voting "${data.judul}"? Tindakan ini permanen dan akan menghapus seluruh kategori, kandidat, dan suara yang sudah masuk. Tidak bisa dibatalkan. Bila voting sudah memiliki suara masuk, seluruh data suara ikut terhapus permanen.`}
			/>
		</div>
	);
}

"use client";

import { useEffect, useState } from "react";

import { Button, Input, useToast } from "@bpsprovkaltara/design-system";

import { Avatar } from "@/presentation/components/ticket-atoms";
import { Icon } from "@/presentation/components/icon";
import { Modal, ModalActions } from "@/presentation/components/modal";
import { ApiClientError } from "@/presentation/lib/api-client";
import {
	useCastBallot,
	useForceCloseVoting,
	useVoting,
} from "@/presentation/hooks/use-voting";
import { useSetBreadcrumbDetail } from "@/presentation/providers/breadcrumb-detail-provider";

import { PartisipasiPanel } from "./partisipasi-panel";

const DANGER = "hsl(var(--feedback-danger))";
const BRAND = "hsl(var(--brand-primary))";
const SUCCESS = "hsl(var(--feedback-success))";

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
	const { toast } = useToast();
	useSetBreadcrumbDetail(data?.judul ?? null);

	const [pilihan, setPilihan] = useState<Record<string, string[]>>({});
	const [errorMsg, setErrorMsg] = useState<Record<string, string>>({});
	const [searchQuery, setSearchQuery] = useState<Record<string, string>>({});
	const [showForceCloseModal, setShowForceCloseModal] = useState(false);
	const [pendingVote, setPendingVote] = useState<{
		kategoriId: string;
		kategoriLabel: string;
		kandidatId: string;
		kandidatNama: string;
		kandidatFoto: string | null;
		previousNama: string | null;
		maxPilih: number;
	} | null>(null);

	useEffect(() => {
		if (!data) return;
		setPilihan(
			Object.fromEntries(data.kategori.map((k) => [k.id, k.pilihanSaya])),
		);
	}, [data]);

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
	const statusLabel =
		data.status === "TERJADWAL"
			? "Terjadwal"
			: data.status === "BERLANGSUNG"
				? "Berlangsung"
				: "Selesai";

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

	async function simpan(kategoriId: string) {
		setErrorMsg((prev) => ({ ...prev, [kategoriId]: "" }));
		try {
			await castBallot.mutateAsync({
				kategoriId,
				kandidatIds: pilihan[kategoriId] ?? [],
			});
			toast({ title: "Pilihan disimpan" });
		} catch (e) {
			setErrorMsg((prev) => ({
				...prev,
				[kategoriId]:
					e instanceof ApiClientError ? e.message : "Gagal menyimpan pilihan.",
			}));
		}
	}

	return (
		<div>
				<div className="t-pagehead">
					<div
						style={{
							display: "flex",
							alignItems: "center",
							justifyContent: "space-between",
							marginBottom: 6,
						}}
					>
						<span
							style={{
								display: "inline-flex",
								alignItems: "center",
								gap: 5,
								fontSize: 11,
								fontWeight: 700,
								textTransform: "uppercase",
								letterSpacing: "0.05em",
								padding: "3px 9px",
								borderRadius: 9999,
								background:
									data.status === "BERLANGSUNG"
										? "hsl(var(--feedback-success) / .12)"
										: data.status === "SELESAI"
											? "hsl(var(--surface-sunken))"
											: "hsl(var(--feedback-warning) / .12)",
								color:
									data.status === "BERLANGSUNG"
										? SUCCESS
										: data.status === "SELESAI"
											? "hsl(var(--content-secondary))"
											: "hsl(var(--feedback-warning))",
							}}
						>
							{data.status === "BERLANGSUNG" && (
								<span
									style={{
										width: 6,
										height: 6,
										borderRadius: "50%",
										background: SUCCESS,
									}}
								/>
							)}
							{statusLabel}
						</span>

						{isSuperadmin && data.status === "BERLANGSUNG" && (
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
					<h1>{data.judul}</h1>
				{data.deskripsi && <p>{data.deskripsi}</p>}
				{data.status === "SELESAI" &&
					data.jumlahPemilih !== undefined &&
					data.totalPemilih !== undefined && (
						<div
							style={{
								marginTop: 10,
								fontSize: 12.5,
								color: "hsl(var(--content-secondary))",
							}}
						>
							{data.totalPemilih > 0
								? `${data.jumlahPemilih} dari ${data.totalPemilih} pegawai memberikan suara`
								: "Belum ada pegawai yang bisa memberikan suara"}
						</div>
					)}
			</div>

			{data.kategori.map((k) => {
				const dipilih = pilihan[k.id] ?? [];
				const jumlahSah =
					dipilih.length >= k.minPilih && dipilih.length <= k.maxPilih;

				return (
					<section
						key={k.id}
						style={{
							border: "1px solid hsl(var(--border-subtle))",
							borderRadius: "var(--radius-lg)",
							background: "hsl(var(--surface-raised))",
							padding: "18px 20px",
							marginBottom: 14,
						}}
					>
						<div
							style={{
								display: "flex",
								justifyContent: "space-between",
								gap: 12,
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
								{k.label}
							</h2>
							{bisaMemilih && (
								<span
									className="t-hintsm"
									style={{
										flexShrink: 0,
										color: "hsl(var(--content-secondary))",
									}}
								>
									{k.minPilih === k.maxPilih
										? `Pilih ${k.minPilih} orang`
										: `Pilih ${k.minPilih}–${k.maxPilih} orang`}
								</span>
							)}
						</div>
						{k.deskripsi && (
							<p
								style={{
									fontSize: 13,
									color: "hsl(var(--content-secondary))",
									margin: "6px 0 0",
									lineHeight: 1.5,
								}}
							>
								{k.deskripsi}
							</p>
						)}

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
														style={{
															height: "100%",
															width: `${maksSuara > 0 ? (h.suara / maksSuara) * 100 : 0}%`,
															background: h.pemenang ? SUCCESS : BRAND,
															borderRadius: 9999,
															transition: "width 200ms",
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
															disabled={!bisaMemilih}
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
																cursor: bisaMemilih ? "pointer" : "default",
																textAlign: "left",
																transition: "border-color 150ms, background 150ms",
																userSelect: "none",
																width: "100%",
																opacity: bisaMemilih ? 1 : 0.85,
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

						{errorMsg[k.id] && (
							<div
								style={{
									marginTop: 10,
									padding: "9px 11px",
									borderRadius: "var(--radius-md)",
									background: "hsl(var(--feedback-danger) / .08)",
									border: `1px solid ${DANGER}`,
									fontSize: 12.5,
									color: DANGER,
								}}
							>
								{errorMsg[k.id]}
							</div>
						)}

						{bisaMemilih && (
							<div
								style={{
									marginTop: 14,
									display: "flex",
									justifyContent: "flex-end",
								}}
							>
								<Button
									size="sm"
									onClick={() => simpan(k.id)}
									loading={castBallot.isPending}
									disabled={!jumlahSah || castBallot.isPending}
								>
									Simpan Pilihan
								</Button>
							</div>
						)}
					</section>
				);
			})}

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
		</div>
	);
}

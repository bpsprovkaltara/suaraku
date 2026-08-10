"use client";

import Link from "next/link";
import { useState } from "react";

import { Button } from "@bpsprovkaltara/design-system";

import { Icon } from "@/presentation/components/icon";
import { ListSkeleton } from "@/presentation/components/skeleton";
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

	return (
		<div>
			<div className="t-pagehead">
				<div>
					<h1>Voting Pegawai</h1>
					<p>Pemilihan penghargaan pegawai per kategori.</p>
				</div>
				{isSuperadmin && (
					<Button onClick={() => setDrawerOpen(true)}>
						<Icon name="plus" size={16} /> Buat Voting
					</Button>
				)}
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
				<ul
					className="t-isstable"
					style={{ listStyle: "none", margin: 0, padding: 0 }}
				>
					{data.map((v) => {
						const meta = STATUS_META[v.status];
						return (
							<li key={v.id}>
								<Link
									href={`/voting/${v.id}`}
									className="t-issrow"
									style={{ textDecoration: "none", color: "inherit" }}
								>
									<span
										style={{
											width: 40,
											height: 40,
											borderRadius: "var(--radius-md)",
											background: "hsl(var(--surface-sunken))",
											display: "flex",
											alignItems: "center",
											justifyContent: "center",
											color: "hsl(var(--content-secondary))",
											flexShrink: 0,
										}}
									>
										<Icon name="award" size={20} />
									</span>
									<span className="t-issrow__main">
										<span className="t-issrow__title">{v.judul}</span>
										<span className="t-issrow__sub">
											{rentang(v.mulaiPada, v.berakhirPada)} ·{" "}
											{v.jumlahKategori} kategori
										</span>
									</span>
									<span className="t-issrow__right">
										<span
											style={{
												display: "inline-flex",
												alignItems: "center",
												gap: 6,
												fontSize: 11.5,
												fontWeight: 600,
												padding: "4px 10px",
												borderRadius: 9999,
												background: `hsl(${meta.tone} / .12)`,
												color: `hsl(${meta.tone})`,
											}}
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
										</span>
										<Icon
											name="chevronRight"
											size={16}
											style={{ color: "hsl(var(--content-tertiary))" }}
										/>
									</span>
								</Link>
							</li>
						);
					})}
				</ul>
			)}

			{drawerOpen && <VotingFormDrawer onClose={() => setDrawerOpen(false)} />}
		</div>
	);
}

"use client";

import { useId, useMemo, useState } from "react";
import { Button } from "@/presentation/components/ui/button";
import { Label } from "@/presentation/components/ui/label";
import { PageHeader } from "@/presentation/components/ui/page-header";
import {
	Tabs,
	TabsList,
	TabsTrigger,
} from "@/presentation/components/ui/tabs";
import {
	Select,
	SelectContent,
	SelectItem,
	SelectTrigger,
	SelectValue,
} from "@/presentation/components/ui/select";
import { YearSelect } from "@/presentation/components/ui/year-select";

import { Icon } from "@/presentation/components/icon";
import { SwitchReveal } from "@/presentation/components/switch-reveal";
import { PageSkeleton } from "@/presentation/components/patterns/page-skeleton";
import { useMonthlyReport } from "@/presentation/hooks/use-tickets";
import { useFeedbackReport } from "@/presentation/hooks/use-anon-feedback";
import {
	AdminPerformance,
	CategoryChart,
	Satisfaction,
	StatusDonut,
} from "@/app/(app)/analitik/analytics-view";
import {
	BULAN_ID_FULL,
	currentMonth,
} from "@/core/services/tickets/analytics-math";
import { FADE_IN } from "@/presentation/lib/motion-classes";

function fmtDec(n: number): string {
	return String(n).replace(".", ",");
}

// MoM delta indicator. `invert` = true means lower is better (e.g. avgHari).
function Delta({ value, invert = false }: { value: number; invert?: boolean }) {
	if (value === 0) {
		return (
			<span
				className="t-kpi-delta"
				style={{ color: "hsl(var(--content-tertiary))" }}
			>
				= sama bulan lalu
			</span>
		);
	}
	const positive = invert ? value < 0 : value > 0;
	const color = positive
		? "hsl(var(--feedback-success))"
		: "hsl(var(--feedback-danger))";
	const arrow = value > 0 ? "▲" : "▼";
	const sign = value > 0 ? "+" : "";
	return (
		<span className="t-kpi-delta" style={{ color, fontSize: 11.5 }}>
			{arrow} {sign}
			{fmtDec(Math.abs(value))} vs bulan lalu
		</span>
	);
}

// KPI card rendered without the design-system KpiCard (to allow ReactNode sub-lines)
function KpiBlock({
	title,
	value,
	helper,
	delta,
	invert = false,
}: {
	title: string;
	value: string;
	helper?: string;
	delta: number;
	invert?: boolean;
}) {
	return (
		<div
			className="t-panel"
			style={{
				padding: "16px 18px",
				borderLeft: "4px solid hsl(var(--brand-primary))",
				display: "flex",
				flexDirection: "column",
				gap: 4,
			}}
		>
			<div
				style={{
					fontSize: 11,
					fontWeight: 700,
					textTransform: "uppercase",
					letterSpacing: "0.07em",
					color: "hsl(var(--content-tertiary))",
				}}
			>
				{title}
			</div>
			<div
				style={{
					fontSize: 26,
					fontWeight: 700,
					fontFamily: "var(--font-mono)",
					color: "hsl(var(--content-primary))",
					lineHeight: 1.1,
				}}
			>
				{value}
			</div>
			{helper && (
				<div style={{ fontSize: 11.5, color: "hsl(var(--content-tertiary))" }}>
					{helper}
				</div>
			)}
			<Delta value={delta} invert={invert} />
		</div>
	);
}

function fmtTanggal(iso: string): string {
	return new Date(iso).toLocaleDateString("id-ID", {
		day: "2-digit",
		month: "short",
		year: "numeric",
		timeZone: "UTC",
	});
}

// Mirrors the DS YearSelect structure exactly: DS Label + Select in a
// space-y-2.5 wrapper, trigger w-full min-w-[10rem], useId htmlFor link.
// Same source/pattern as YearSelect so Bulan and Tahun labels are visually
// identical. No MonthSelect exists in the design-system, so this local
// component replicates it from the same DS primitives.
function MonthSelect({
	value,
	onChange,
	disabledMonths = [],
	label = "Bulan",
	placeholder = "Pilih bulan",
	disabled = false,
	className,
	id,
}: {
	value?: number;
	onChange?: (month: number) => void;
	disabledMonths?: number[];
	label?: string;
	placeholder?: string;
	disabled?: boolean;
	className?: string;
	id?: string;
}) {
	const autoId = useId();
	const selectId = id ?? autoId;
	return (
		<div className={`space-y-2.5 ${className ?? ""}`}>
			<Label className="text-sm" htmlFor={selectId}>{label}</Label>
			<Select
				value={value == null ? undefined : String(value)}
				onValueChange={(v) => onChange?.(Number(v))}
				disabled={disabled}
			>
				<SelectTrigger id={selectId} className="w-full min-w-[10rem]">
					<SelectValue placeholder={placeholder} />
				</SelectTrigger>
				<SelectContent>
					{BULAN_ID_FULL.map((nama, i) => (
						<SelectItem
							key={i}
							value={String(i)}
							disabled={disabledMonths.includes(i)}
						>
							{nama}
						</SelectItem>
					))}
				</SelectContent>
			</Select>
		</div>
	);
}

// Shared Bulan/Tahun picker for both report sections. `maxBulan`/`maxTahun` is
// the upper bound (the current, in-progress month): past and current months are
// selectable, strictly-future months are disabled. Lets a report be exported
// before month-end instead of waiting for the month to finish.
function MonthPicker({
	bulan,
	tahun,
	maxBulan,
	maxTahun,
	onBulan,
	onTahun,
}: {
	bulan: number;
	tahun: number;
	maxBulan: number;
	maxTahun: number;
	onBulan: (b: number) => void;
	onTahun: (t: number) => void;
}) {
	const isFutureBulan = (i: number) => tahun === maxTahun && i > maxBulan;

	function handleTahunChange(nextTahun: number) {
		onTahun(nextTahun);
		if (nextTahun === maxTahun && bulan > maxBulan) onBulan(maxBulan);
	}

	return (
		<div
			style={{
				display: "flex",
				gap: 8,
				alignItems: "flex-end",
				flexWrap: "wrap",
			}}
		>
			<MonthSelect
				value={bulan}
				onChange={onBulan}
				disabledMonths={Array.from({ length: 12 }, (_, i) => i).filter(
					isFutureBulan,
				)}
			/>
			<YearSelect
				value={tahun}
				onChange={handleTahunChange}
				fromYear={maxTahun - 5}
				toYear={maxTahun}
			/>
		</div>
	);
}

// SUPERADMIN-only recap of the anonymous kritik & saran channel.
function FeedbackSection() {
	// Upper bound = current month at mount; the picker cannot select a future
	// month, but the in-progress current month IS selectable.
	const maxRange = useMemo(() => currentMonth(new Date()), []);
	const [bulan, setBulan] = useState<number>(maxRange.bulan);
	const [tahun, setTahun] = useState<number>(maxRange.tahun);

	const { data, isLoading, isError } = useFeedbackReport({ bulan, tahun });

	function handleDownloadCsv() {
		const a = document.createElement("a");
		a.href = `/api/v1/kritik-saran/report/download?bulan=${bulan}&tahun=${tahun}`;
		document.body.appendChild(a);
		a.click();
		document.body.removeChild(a);
	}

	if (isLoading) {
		return (
			<div className="t-panel" style={{ padding: 18 }}>
				Memuat rekap kritik &amp; saran…
			</div>
		);
	}
	if (isError || !data) {
		return (
			<div className="t-panel" style={{ padding: 18 }}>
				Rekap kritik &amp; saran tidak dapat dimuat.
			</div>
		);
	}

	const { current: c, delta } = data;

	return (
		<div className={FADE_IN}>
			<p style={{ fontSize: 13.5, color: "hsl(var(--content-secondary))", margin: "0 0 12px" }}>
				{data.periode.label} — kanal anonim (tanpa identitas)
			</p>

			<div
				className="t-panel t-no-print"
				style={{ padding: 14, marginBottom: 16 }}
			>
				<div
					style={{
						display: "flex",
						alignItems: "flex-end",
						justifyContent: "space-between",
						gap: 16,
						flexWrap: "wrap",
					}}
				>
					<MonthPicker
						bulan={bulan}
						tahun={tahun}
						maxBulan={maxRange.bulan}
						maxTahun={maxRange.tahun}
						onBulan={setBulan}
						onTahun={setTahun}
					/>
					<div
						style={{
							display: "flex",
							gap: 8,
							alignItems: "center",
							flexWrap: "wrap",
						}}
					>
						<Button variant="outline" onClick={handleDownloadCsv}>
							<Icon name="fileText" size={15} />
							Export CSV Masukan
						</Button>
						<Button
							variant="outline"
							onClick={() =>
								window.open(
									`/laporan/cetak/masukan?bulan=${bulan}&tahun=${tahun}`,
									"_blank",
								)
							}
						>
							<Icon name="fileText" size={15} />
							Cetak / PDF
						</Button>
					</div>
				</div>
			</div>

			<div className="t-kpis">
				<KpiBlock
					title="Masukan Masuk"
					value={String(c.masuk)}
					delta={delta.masuk}
				/>
			</div>

			<div className="t-an-grid t-an-2">
				<div className="t-panel" style={{ padding: 18 }}>
					<h3 style={{ marginTop: 0, marginBottom: 12, fontSize: 14 }}>
						Per Kategori
					</h3>
					{c.perKategori.length === 0 ? (
						<p style={{ color: "hsl(var(--content-tertiary))", fontSize: 13 }}>
							Belum ada masukan pada periode ini.
						</p>
					) : (
						<div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
							{c.perKategori.map((k) => (
								<div
									key={k.kategori ?? "__none__"}
									style={{
										display: "flex",
										justifyContent: "space-between",
										fontSize: 13,
									}}
								>
									<span>{k.kategori ?? "Tanpa kategori"}</span>
									<span
										style={{ fontFamily: "var(--font-mono)", fontWeight: 700 }}
									>
										{k.n}
									</span>
								</div>
							))}
						</div>
					)}
				</div>

				<div className="t-panel" style={{ padding: 18 }}>
					<h3 style={{ marginTop: 0, marginBottom: 12, fontSize: 14 }}>
						Daftar Masukan ({c.entri.length})
					</h3>
					{c.entri.length === 0 ? (
						<p style={{ color: "hsl(var(--content-tertiary))", fontSize: 13 }}>
							Belum ada masukan pada periode ini.
						</p>
					) : (
						<div
							style={{
								display: "flex",
								flexDirection: "column",
								gap: 12,
								maxHeight: 420,
								overflowY: "auto",
							}}
						>
							{c.entri.map((e, i) => (
								<div
									key={i}
									style={{
										paddingBottom: 12,
										borderBottom: "1px solid hsl(var(--border-subtle))",
									}}
								>
									<div
										style={{
											display: "flex",
											gap: 8,
											alignItems: "center",
											marginBottom: 4,
											fontSize: 11,
											color: "hsl(var(--content-tertiary))",
										}}
									>
										{e.kategoriBebas && (
											<span
												style={{
													padding: "1px 7px",
													borderRadius: 999,
													background: "hsl(var(--surface-sunken))",
													fontWeight: 600,
												}}
											>
												{e.kategoriBebas}
											</span>
										)}
										<span>{fmtTanggal(e.createdAt)}</span>
									</div>
									<p style={{ margin: 0, fontSize: 13, lineHeight: 1.5 }}>
										{e.isi}
									</p>
								</div>
							))}
						</div>
					)}
				</div>
			</div>
		</div>
	);
}

function TicketReportSection() {
	// Upper bound = current month; the in-progress month is selectable so the
	// report need not wait for month-end.
	const maxRange = useMemo(() => currentMonth(new Date()), []);
	const [bulan, setBulan] = useState<number>(maxRange.bulan);
	const [tahun, setTahun] = useState<number>(maxRange.tahun);

	const { data, isLoading, isError } = useMonthlyReport({ bulan, tahun });

	if (isLoading) {
		return <PageSkeleton variant="cards" />;
	}

	if (isError || !data) {
		return (
			<div className="t-panel" style={{ padding: 18 }}>
				Laporan tidak dapat dimuat.
			</div>
		);
	}

	const { periode, current: c, delta } = data;
	const r = c.ringkasan;

	function exportCsv() {
		const rows: string[][] = [
			["Metrik", "Nilai", "Periode"],
			["Tiket Masuk", String(r.masuk), periode.label],
			["Tiket Selesai", String(r.selesai), periode.label],
			["Rasio Penyelesaian (%)", String(r.selesaiPct), periode.label],
			["Rata-rata Penyelesaian (hari)", String(r.avgHari), periode.label],
			["Kepuasan", String(r.kepuasan), periode.label],
			["Jumlah Penilaian", String(r.jumlahPenilaian), periode.label],
			[],
			["Status", "Jumlah"],
			...c.status.map((s) => [s.status, String(s.n)]),
			[],
			["Kategori", "Jumlah"],
			...c.kategori.map((k) => [k.label, String(k.count)]),
			[],
			["Admin", "Bidang", "Tiket", "Avg Hari", "Rating"],
			...c.admin.map((a) => [
				a.nama,
				a.bidangLabel,
				String(a.tiket),
				String(a.avgHari),
				String(a.rating),
			]),
		];
		const csv = rows
			.map((row) =>
				row.map((cell) => `"${String(cell).replace(/"/g, '""')}"`).join(","),
			)
			.join("\n");
		const blob = new Blob([csv], { type: "text/csv;charset=utf-8" });
		const url = URL.createObjectURL(blob);
		const a = document.createElement("a");
		a.href = url;
		a.download = `laporan-tiket-${periode.label.replace(/\s+/g, "-").toLowerCase()}.csv`;
		a.click();
		URL.revokeObjectURL(url);
	}

	return (
		<div className={FADE_IN}>
			<p style={{ fontSize: 13.5, color: "hsl(var(--content-secondary))", margin: "0 0 12px" }}>
				{periode.label}
			</p>

			<div
				className="t-panel t-no-print"
				style={{ padding: 14, marginBottom: 16 }}
			>
				<div
					style={{
						display: "flex",
						alignItems: "flex-end",
						justifyContent: "space-between",
						gap: 16,
						flexWrap: "wrap",
					}}
				>
					<MonthPicker
						bulan={bulan}
						tahun={tahun}
						maxBulan={maxRange.bulan}
						maxTahun={maxRange.tahun}
						onBulan={setBulan}
						onTahun={setTahun}
					/>
					<div
						style={{
							display: "flex",
							gap: 8,
							alignItems: "center",
							flexWrap: "wrap",
						}}
					>
						<Button variant="outline" onClick={exportCsv}>
							<Icon name="fileText" size={15} />
							Export CSV Tiket
						</Button>
						<Button
							onClick={() =>
								window.open(
									`/laporan/cetak/tiket?bulan=${bulan}&tahun=${tahun}`,
									"_blank",
								)
							}
						>
							<Icon name="fileText" size={15} />
							Cetak / PDF
						</Button>
					</div>
				</div>
			</div>

			<div className="t-kpis">
				<KpiBlock
					title="Tiket Masuk"
					value={String(r.masuk)}
					delta={delta.masuk}
				/>
				<KpiBlock
					title="Tiket Selesai"
					value={String(r.selesai)}
					delta={delta.selesai}
				/>
				<KpiBlock
					title="Rasio Penyelesaian"
					value={`${r.selesaiPct}%`}
					helper="Selesai ÷ Masuk"
					delta={delta.selesaiPct}
				/>
				<KpiBlock
					title="Rata-rata Penyelesaian"
					value={`${fmtDec(r.avgHari)} hari`}
					delta={delta.avgHari}
					invert
				/>
				<KpiBlock
					title="Kepuasan"
					value={`${fmtDec(r.kepuasan)}/5`}
					helper={`${r.jumlahPenilaian} penilaian`}
					delta={delta.kepuasan}
				/>
			</div>

			<div className="t-an-grid t-an-2">
				<StatusDonut data={c.status} label={periode.label} />
				<CategoryChart data={c.kategori} />
			</div>

			<div className="t-an-grid">
				<AdminPerformance data={c.admin} label={periode.label} />
			</div>

			{/* Satisfaction */}
			<div className="t-an-grid t-an-2b">
				<Satisfaction
					kepuasan={c.kepuasan}
					avgKepuasan={r.kepuasan}
					jumlahPenilaian={r.jumlahPenilaian}
				/>
			</div>
		</div>
	);
}

type ReportTab = "tiket" | "masukan";

export function ReportView({
	canSeeFeedback = false,
}: {
	canSeeFeedback?: boolean;
}) {
	const [activeTab, setActiveTab] = useState<ReportTab>("tiket");

	return (
		<>
			<div className="mb-[22px]">
				<PageHeader
					title="Laporan"
					description={
						canSeeFeedback
							? "Laporan kinerja tiket dan rekap ide & masukan bulanan."
							: "Laporan kinerja tiket bulanan."
					}
				/>
			</div>

			{canSeeFeedback && (
				<Tabs value={activeTab} onValueChange={(value) => setActiveTab(value as "tiket" | "masukan")}>
					<TabsList className="mb-[22px]">
						<TabsTrigger value="tiket">Kinerja Tiket</TabsTrigger>
						<TabsTrigger value="masukan">Ide dan Masukan</TabsTrigger>
					</TabsList>
				</Tabs>
			)}

			<SwitchReveal switchKey={activeTab}>
				{activeTab === "tiket" || !canSeeFeedback ? (
					<TicketReportSection />
				) : (
					<FeedbackSection />
				)}
			</SwitchReveal>
		</>
	);
}

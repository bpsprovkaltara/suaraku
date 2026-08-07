import { STATUS_CONFIG } from "@/application/tickets/status";
import type { MonthlyReportView } from "@/core/use-cases/tickets/GetMonthlyReport";

function fmtDec(n: number): string {
	return String(n).replace(".", ",");
}

export function TicketPrintReport({ data }: { data: MonthlyReportView }) {
	const { periode, current: c } = data;
	const r = c.ringkasan;
	const now = new Date().toLocaleString("id-ID", {
		day: "2-digit",
		month: "long",
		year: "numeric",
		hour: "2-digit",
		minute: "2-digit",
	});

	const totalStatus = c.status.reduce((s, x) => s + x.n, 0);
	const totalKategori = c.kategori.reduce((s, x) => s + x.count, 0);
	const totalKepuasan = c.kepuasan.reduce((s, x) => s + x.n, 0);

	return (
		<div className="rpt-page">
			{/* Kop Surat */}
			<div className="rpt-kop">
				{/* eslint-disable-next-line @next/next/no-img-element */}
				<img src="/bps.jpg" alt="Logo BPS" className="rpt-kop__logo" />
				<div className="rpt-kop__text">
					<div className="rpt-kop__judul">BADAN PUSAT STATISTIK</div>
					<div className="rpt-kop__judul">PROVINSI KALIMANTAN UTARA</div>
					<div className="rpt-kop__alamat">
						Jl. H. Maskur No.21, Tj. Selor Hilir, Kec. Tj. Selor, Kabupaten
						Bulungan, Provinsi Kalimantan Utara 77214
					</div>
				</div>
				{/* eslint-disable-next-line @next/next/no-img-element */}
				<img src="/favicon.svg" alt="Logo Suaraku" className="rpt-kop__logo" />
			</div>

			{/* Title */}
			<div className="rpt-title-block">
				<h1>Laporan Kinerja Tiket Bulanan</h1>
				<p className="rpt-subtitle">Periode: {periode.label}</p>
			</div>

			{/* Meta */}
			<div className="rpt-meta">
				<div className="rpt-meta__item">
					<span>Sistem:</span> <b>Suaraku</b>
				</div>
				<div className="rpt-meta__item">
					<span>Dicetak:</span> <b>{now}</b>
				</div>
				<div className="rpt-meta__item">
					<span>Periode:</span> <b>{periode.label}</b>
				</div>
			</div>

			{/* Ringkasan KPI */}
			<div className="rpt-section">
				<div className="rpt-section__head">Ringkasan Kinerja</div>
				<div className="rpt-kpis">
					<div className="rpt-kpi">
						<div className="rpt-kpi__label">Tiket Masuk</div>
						<div className="rpt-kpi__value">{r.masuk}</div>
					</div>
					<div className="rpt-kpi">
						<div className="rpt-kpi__label">Tiket Selesai</div>
						<div className="rpt-kpi__value">{r.selesai}</div>
					</div>
					<div className="rpt-kpi">
						<div className="rpt-kpi__label">Rasio Penyelesaian</div>
						<div className="rpt-kpi__value">{r.selesaiPct}%</div>
					</div>
					<div className="rpt-kpi">
						<div className="rpt-kpi__label">Rata-rata Waktu</div>
						<div className="rpt-kpi__value">{fmtDec(r.avgHari)}</div>
						<div className="rpt-kpi__sub">hari</div>
					</div>
					<div className="rpt-kpi">
						<div className="rpt-kpi__label">Kepuasan</div>
						<div className="rpt-kpi__value">{fmtDec(r.kepuasan)}</div>
						<div className="rpt-kpi__sub">/5,0 ({r.jumlahPenilaian} nilai)</div>
					</div>
				</div>
			</div>

			{/* Tabel Status */}
			<div className="rpt-section">
				<div className="rpt-section__head">Distribusi Status Tiket</div>
				<table className="rpt-table">
					<thead>
						<tr>
							<th>Status</th>
							<th className="num">Jumlah</th>
							<th className="num">Persentase</th>
						</tr>
					</thead>
					<tbody>
						{c.status.map((s) => (
							<tr key={s.status}>
								<td>{STATUS_CONFIG[s.status].label}</td>
								<td className="num">{s.n}</td>
								<td className="num">
									{totalStatus > 0 ? Math.round((s.n / totalStatus) * 100) : 0}%
								</td>
							</tr>
						))}
						<tr className="rpt-table__total">
							<td>Total</td>
							<td className="num">{totalStatus}</td>
							<td className="num">100%</td>
						</tr>
					</tbody>
				</table>
			</div>

			{/* Tabel Kategori */}
			{c.kategori.length > 0 && (
				<div className="rpt-section">
					<div className="rpt-section__head">Tiket per Kategori</div>
					<table className="rpt-table">
						<thead>
							<tr>
								<th>No</th>
								<th>Kategori</th>
								<th className="num">Jumlah Tiket</th>
								<th className="num">Persentase</th>
							</tr>
						</thead>
						<tbody>
							{c.kategori.map((k, i) => (
								<tr key={k.slug}>
									<td>{i + 1}</td>
									<td>{k.label}</td>
									<td className="num">{k.count}</td>
									<td className="num">
										{totalKategori > 0
											? Math.round((k.count / totalKategori) * 100)
											: 0}
										%
									</td>
								</tr>
							))}
							<tr className="rpt-table__total">
								<td></td>
								<td>Total</td>
								<td className="num">{totalKategori}</td>
								<td className="num">100%</td>
							</tr>
						</tbody>
					</table>
				</div>
			)}

			{/* Tabel Kinerja Admin */}
			{c.admin.length > 0 && (
				<div className="rpt-section">
					<div className="rpt-section__head">Kinerja Tim Admin</div>
					<table className="rpt-table">
						<thead>
							<tr>
								<th>No</th>
								<th>Nama Admin</th>
								<th>Bidang</th>
								<th className="num">Tiket Ditangani</th>
								<th className="num">Rata-rata Waktu</th>
								<th className="num">Rating</th>
							</tr>
						</thead>
						<tbody>
							{c.admin.map((a, i) => (
								<tr key={i}>
									<td>{i + 1}</td>
									<td>{a.nama}</td>
									<td>{a.bidangLabel}</td>
									<td className="num">{a.tiket}</td>
									<td className="num">{fmtDec(a.avgHari)} hari</td>
									<td className="num">{fmtDec(a.rating)} / 5,0</td>
								</tr>
							))}
						</tbody>
					</table>
				</div>
			)}

			{/* Tabel Kepuasan */}
			{totalKepuasan > 0 && (
				<div className="rpt-section">
					<div className="rpt-section__head">Distribusi Penilaian Kepuasan</div>
					<table className="rpt-table">
						<thead>
							<tr>
								<th>Rating Bintang</th>
								<th className="num">Jumlah</th>
								<th className="num">Persentase</th>
							</tr>
						</thead>
						<tbody>
							{c.kepuasan.map((row) => (
								<tr key={row.star}>
									<td>
										{"★".repeat(row.star)} ({row.star} dari 5)
									</td>
									<td className="num">{row.n}</td>
									<td className="num">
										{totalKepuasan > 0
											? Math.round((row.n / totalKepuasan) * 100)
											: 0}
										%
									</td>
								</tr>
							))}
							<tr className="rpt-table__total">
								<td>Total Penilaian</td>
								<td className="num">{totalKepuasan}</td>
								<td className="num">100%</td>
							</tr>
						</tbody>
					</table>
				</div>
			)}

			{/* Footer */}
			<div className="rpt-footer">
				<span className="rpt-footer__brand">
					Suaraku — BPS Provinsi Kalimantan Utara
				</span>
				<span>Halaman 1 · Dicetak pada {now}</span>
			</div>
		</div>
	);
}

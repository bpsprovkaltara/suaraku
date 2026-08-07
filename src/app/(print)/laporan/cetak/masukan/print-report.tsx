import type { FeedbackReportView } from "@/core/use-cases/anon-feedback/GetFeedbackReport";

function fmtTanggal(iso: string | Date): string {
	return new Date(iso).toLocaleDateString("id-ID", {
		day: "2-digit",
		month: "long",
		year: "numeric",
		timeZone: "UTC",
	});
}

export function FeedbackPrintReport({ data }: { data: FeedbackReportView }) {
	const { periode, current: c } = data;
	const now = new Date().toLocaleString("id-ID", {
		day: "2-digit",
		month: "long",
		year: "numeric",
		hour: "2-digit",
		minute: "2-digit",
	});

	const totalKategori = c.perKategori.reduce((s, x) => s + x.n, 0);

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
				<h1>Rekap Ide dan Masukan Bulanan</h1>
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
					<span>Kanal:</span> <b>Anonim (tanpa identitas)</b>
				</div>
			</div>

			{/* Catatan */}
			<div className="rpt-note">
				<b>Catatan:</b> Seluruh masukan dalam laporan ini disampaikan melalui
				kanal anonim Suaraku. Tidak ada data identitas pegawai yang tercatat
				atau ditampilkan.
			</div>

			{/* Ringkasan */}
			<div className="rpt-section">
				<div className="rpt-section__head">Ringkasan</div>
				<div className="rpt-kpis" style={{ gridTemplateColumns: "1fr" }}>
					<div className="rpt-kpi">
						<div className="rpt-kpi__label">Total Masukan Diterima</div>
						<div className="rpt-kpi__value">{c.masuk}</div>
						<div className="rpt-kpi__sub">pada {periode.label}</div>
					</div>
				</div>
			</div>

			{/* Tabel Per Kategori */}
			<div className="rpt-section">
				<div className="rpt-section__head">Distribusi per Kategori</div>
				<table className="rpt-table">
					<thead>
						<tr>
							<th>No</th>
							<th>Kategori</th>
							<th className="num">Jumlah</th>
							<th className="num">Persentase</th>
						</tr>
					</thead>
					<tbody>
						{c.perKategori.length === 0 ? (
							<tr>
								<td colSpan={4} style={{ textAlign: "center", color: "#888" }}>
									Belum ada masukan pada periode ini.
								</td>
							</tr>
						) : (
							<>
								{c.perKategori.map((k, i) => (
									<tr key={k.kategori ?? `__none_${i}`}>
										<td>{i + 1}</td>
										<td>{k.kategori ?? "Tanpa kategori"}</td>
										<td className="num">{k.n}</td>
										<td className="num">
											{totalKategori > 0
												? Math.round((k.n / totalKategori) * 100)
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
							</>
						)}
					</tbody>
				</table>
			</div>

			{/* Daftar Masukan */}
			{c.entri.length > 0 && (
				<div className="rpt-section">
					<div className="rpt-section__head">
						Daftar Ide &amp; Masukan ({c.entri.length})
					</div>
					<table className="rpt-table">
						<thead>
							<tr>
								<th style={{ width: 30 }}>No</th>
								<th style={{ width: 90 }}>Tanggal</th>
								<th style={{ width: 120 }}>Kategori</th>
								<th>Isi Masukan</th>
							</tr>
						</thead>
						<tbody>
							{c.entri.map((e, i) => (
								<tr key={i}>
									<td className="num">{i + 1}</td>
									<td>{fmtTanggal(e.createdAt)}</td>
									<td>{e.kategoriBebas ?? "—"}</td>
									<td>{e.isi}</td>
								</tr>
							))}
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

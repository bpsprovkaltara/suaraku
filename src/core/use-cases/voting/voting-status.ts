// Status event voting. Sengaja turunan waktu, bukan kolom tersimpan: tidak ada
// job terjadwal yang bisa macet dan tidak ada baris status yang bisa basi.
// Ini satu-satunya sumber kebenaran status — route dan UI menerimanya dari API.
export type VotingStatus = "TERJADWAL" | "BERLANGSUNG" | "SELESAI";

/**
 * Batas ditetapkan eksplisit: voting dibuka tepat pada detik `mulai` dan
 * tertutup tepat pada detik `berakhir`, atau saat `ditutupPaksaPada` terpenuhi.
 */
export function votingStatus(
	mulai: Date,
	berakhir: Date,
	now: Date,
	ditutupPaksaPada?: Date | null,
): VotingStatus {
	if (ditutupPaksaPada && now.getTime() >= ditutupPaksaPada.getTime()) {
		return "SELESAI";
	}
	if (now.getTime() < mulai.getTime()) return "TERJADWAL";
	if (now.getTime() < berakhir.getTime()) return "BERLANGSUNG";
	return "SELESAI";
}

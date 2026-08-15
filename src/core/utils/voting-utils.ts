type VotingKategoriContext = {
	id: string;
	pilihanSaya: string[];
};

export function nextUnvotedKategori(
	kategori: VotingKategoriContext[],
	currentKategoriId: string
): string | null {
	const currentIndex = kategori.findIndex((k) => k.id === currentKategoriId);
	if (currentIndex === -1) return null;

	for (let i = currentIndex + 1; i < kategori.length; i++) {
		if (kategori[i]!.pilihanSaya.length === 0) {
			return kategori[i]!.id;
		}
	}
	return null;
}
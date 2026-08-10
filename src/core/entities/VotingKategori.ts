import { ValidationError } from "@/core/errors";

// VotingKategori — kategori penghargaan milik satu event. minPilih..maxPilih
// membatasi ukuran surat suara pemilih di kategori ini.

export type VotingKategoriProps = {
	id: string;
	label: string;
	deskripsi: string | null;
	minPilih: number;
	maxPilih: number;
	urutan: number;
	votingId: string;
};

export class VotingKategori {
	private constructor(private readonly props: VotingKategoriProps) {}

	static create(props: VotingKategoriProps): VotingKategori {
		const entity = new VotingKategori(props);
		entity.validate();
		return entity;
	}

	private validate(): void {
		if (!this.props.label.trim())
			throw new ValidationError("Label kategori wajib diisi.");
		if (this.props.minPilih < 1) {
			throw new ValidationError("Jumlah pilihan minimal harus 1 atau lebih.");
		}
		if (this.props.maxPilih < this.props.minPilih) {
			throw new ValidationError(
				"Jumlah pilihan maksimal tidak boleh kurang dari jumlah minimal.",
			);
		}
	}

	get id(): string {
		return this.props.id;
	}
	get label(): string {
		return this.props.label;
	}
	get minPilih(): number {
		return this.props.minPilih;
	}
	get maxPilih(): number {
		return this.props.maxPilih;
	}
	get votingId(): string {
		return this.props.votingId;
	}

	toJSON(): VotingKategoriProps {
		return { ...this.props };
	}
}

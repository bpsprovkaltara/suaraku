import { ValidationError } from "@/core/errors";

// Voting — event penghargaan pegawai yang dibuka on-demand. Status tidak
// disimpan di sini: ia turunan mulaiPada/berakhirPada, lihat voting-status.ts.

export type VotingProps = {
	id: string;
	judul: string;
	deskripsi: string | null;
	mulaiPada: Date;
	berakhirPada: Date;
	ditutupPaksaPada: Date | null;
	shareToken: string;
	createdAt: Date;
	updatedAt: Date;
};

export type VotingMutableProps = Omit<
	VotingProps,
	"id" | "shareToken" | "createdAt" | "updatedAt"
>;

export class Voting {
	private constructor(private readonly props: VotingProps) {}

	static create(props: VotingProps): Voting {
		const entity = new Voting(props);
		entity.validate();
		return entity;
	}

	private validate(): void {
		if (!this.props.judul.trim())
			throw new ValidationError("Judul voting wajib diisi.");
		if (!this.props.shareToken.trim())
			throw new ValidationError("Share token voting wajib diisi.");
		if (this.props.berakhirPada.getTime() <= this.props.mulaiPada.getTime()) {
			throw new ValidationError("Waktu berakhir harus setelah waktu mulai.");
		}
	}

	get id(): string {
		return this.props.id;
	}
	get judul(): string {
		return this.props.judul;
	}
	get deskripsi(): string | null {
		return this.props.deskripsi;
	}
	get mulaiPada(): Date {
		return this.props.mulaiPada;
	}
	get berakhirPada(): Date {
		return this.props.berakhirPada;
	}
	get ditutupPaksaPada(): Date | null {
		return this.props.ditutupPaksaPada;
	}
	get shareToken(): string {
		return this.props.shareToken;
	}
	get createdAt(): Date {
		return this.props.createdAt;
	}
	get updatedAt(): Date {
		return this.props.updatedAt;
	}

	update(patch: Partial<VotingMutableProps>): Voting {
		return Voting.create({ ...this.props, ...patch, updatedAt: new Date() });
	}

	toJSON(): VotingProps {
		return { ...this.props };
	}
}

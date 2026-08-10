import { describe, expect, it } from "vitest";

import { votingStatus } from "@/core/use-cases/voting/voting-status";

const mulai = new Date("2026-08-01T00:00:00.000Z");
const berakhir = new Date("2026-08-31T00:00:00.000Z");

describe("votingStatus", () => {
	it("sebelum mulai → TERJADWAL", () => {
		expect(
			votingStatus(mulai, berakhir, new Date("2026-07-31T23:59:59.999Z")),
		).toBe("TERJADWAL");
	});

	it("tepat pada detik mulai → BERLANGSUNG", () => {
		expect(votingStatus(mulai, berakhir, mulai)).toBe("BERLANGSUNG");
	});

	it("di tengah rentang → BERLANGSUNG", () => {
		expect(
			votingStatus(mulai, berakhir, new Date("2026-08-15T12:00:00.000Z")),
		).toBe("BERLANGSUNG");
	});

	it("tepat pada detik berakhir → SELESAI", () => {
		expect(votingStatus(mulai, berakhir, berakhir)).toBe("SELESAI");
	});

	it("setelah berakhir → SELESAI", () => {
		expect(
			votingStatus(mulai, berakhir, new Date("2026-09-01T00:00:00.000Z")),
		).toBe("SELESAI");
	});
});

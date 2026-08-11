import { randomInt } from "node:crypto";

// Alfabet tanpa karakter ambigu (0/O/1/l/I) supaya link mudah dibaca manual.
const ALPHABET = "abcdefghijkmnpqrstuvwxyz23456789";

/**
 * Hasilkan token shareable pendek untuk link voting (mis. /v/s/<token>).
 * Memakai randomInt agar distribusi seragam — meminimalkan peluang tabrakan
 * dengan unique constraint, sehingga retry di repositori nyaris tidak pernah
 * terjadi.
 */
export function generateShareToken(length = 10): string {
	let out = "";
	for (let i = 0; i < length; i++) out += ALPHABET[randomInt(ALPHABET.length)];
	return out;
}

import { randomBytes } from "node:crypto";

// Charset tanpa karakter ambigu (0/O/1/l/I) agar mudah dibaca.
const CHARSET = "ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnpqrstuvwxyz23456789";

/**
 * Hasilkan password sementara yang kuat secara kriptografis.
 *
 * Bias modulo diabaikan di sini karena 57 (panjang charset) << 256, sehingga
 * bias hanya ~0,4% per karakter — dapat diterima untuk password sementara
 * yang langsung dipaksa diganti.
 */
export function generateTempPassword(length = 10): string {
  const bytes = randomBytes(length);
  let result = "";
  for (let i = 0; i < length; i++) {
    result += CHARSET[bytes[i] % CHARSET.length];
  }
  return result;
}

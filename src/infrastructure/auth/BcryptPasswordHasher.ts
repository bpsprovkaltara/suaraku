import type { IPasswordHasher } from "@/core/ports/IPasswordHasher";

// bcrypt hanya membaca 72 byte pertama, sedangkan Bun.password mem-pre-hash
// input yang lebih panjang; potong ke 72 byte supaya hash bcryptjs lama cocok.
const BCRYPT_MAX_BYTES = 72;

function bcryptInput(plain: string): Uint8Array {
  return new TextEncoder().encode(plain).subarray(0, BCRYPT_MAX_BYTES);
}

// Concrete adapter for the IPasswordHasher port (Bun.password, bcrypt).
export class BcryptPasswordHasher implements IPasswordHasher {
  constructor(private readonly rounds = 10) {}

  hash(plain: string): Promise<string> {
    return Bun.password.hash(bcryptInput(plain), { algorithm: "bcrypt", cost: this.rounds });
  }

  verify(plain: string, hash: string): Promise<boolean> {
    return Bun.password.verify(bcryptInput(plain), hash);
  }
}

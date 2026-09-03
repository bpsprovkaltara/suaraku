// Port for password hashing. Defined in core so use cases stay free of bcrypt;
// the infrastructure layer supplies the concrete adapter (Dependency Inversion).

export interface IPasswordHasher {
  hash(plain: string): Promise<string>;
  verify(plain: string, hash: string): Promise<boolean>;
}

import { afterEach, describe, expect, it } from "bun:test";
import { stubEnv, unstubAllEnvs } from "./helpers/bun-compat";

// `bun test` tidak punya `vi.resetModules`; query unik memaksa next.config dievaluasi ulang.
let muatUlang = 0;

async function contentSecurityPolicy(nodeEnv: string, menaraBaseUrl?: string) {
  stubEnv("NODE_ENV", nodeEnv);
  stubEnv("MENARA_BASE_URL", menaraBaseUrl ?? "");

  const { default: config }: typeof import("../next.config") = await import(`../next.config?muat=${++muatUlang}`);
  const entries = await config.headers?.();
  const csp = entries?.[0]?.headers.find(
    (header) => header.key === "Content-Security-Policy",
  );

  return csp?.value;
}

describe("Next.js Content-Security-Policy", () => {
  afterEach(() => {
    unstubAllEnvs();
  });

  it("allows the Impeccable live picker only in development", async () => {
    const development = await contentSecurityPolicy("development");
    const production = await contentSecurityPolicy("production");
    const test = await contentSecurityPolicy("test");

    expect(development).toContain(
      "script-src 'self' 'unsafe-inline' 'unsafe-eval' http://localhost:8400",
    );
    expect(development).toContain(
      "connect-src 'self' http://localhost:8400",
    );
    expect(production).not.toContain("http://localhost:8400");
    expect(test).not.toContain("http://localhost:8400");
  });

  it("mengizinkan img-src ke origin Menara saja, bukan path-nya", async () => {
    const csp = await contentSecurityPolicy(
      "production",
      "https://menara.example.go.id/api/sync/v1",
    );
    expect(csp).toContain("img-src 'self' data: blob: https://menara.example.go.id");
    // Path tidak boleh ikut: CSP mencocokkan origin, dan membawa path hanya
    // menghasilkan direktif yang membingungkan.
    expect(csp).not.toContain("/api/sync/v1");
  });

  it("tidak menambah origin apa pun saat MENARA_BASE_URL kosong atau rusak", async () => {
    const kosong = await contentSecurityPolicy("production");
    const rusak = await contentSecurityPolicy("production", "bukan-url");

    expect(kosong).toContain("img-src 'self' data: blob:;");
    expect(rusak).toContain("img-src 'self' data: blob:;");
  });
});

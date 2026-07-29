import { afterEach, describe, expect, it, vi } from "vitest";

async function contentSecurityPolicy(nodeEnv: string) {
  vi.resetModules();
  vi.stubEnv("NODE_ENV", nodeEnv);

  const { default: config } = await import("../next.config");
  const entries = await config.headers?.();
  const csp = entries?.[0]?.headers.find(
    (header) => header.key === "Content-Security-Policy",
  );

  return csp?.value;
}

describe("Next.js Content-Security-Policy", () => {
  afterEach(() => {
    vi.unstubAllEnvs();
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
});

import { describe, expect, it } from "bun:test";

import { Webhook } from "@/core/entities/Webhook";
import type { IWebhookRepository } from "@/core/repositories/IWebhookRepository";
import { TestWebhook } from "@/core/use-cases/webhooks/TestWebhook";
import { dispatchWebhooks } from "@/infrastructure/webhooks/dispatch";
import { postWebhookAman, type LookupAlamat } from "@/shared-kernel/safe-webhook-post";
import { assertSafeWebhookUrl, isPrivateIp } from "@/shared-kernel/safe-webhook-url";
import { isErr, isOk } from "@/shared-kernel/result";

describe("isPrivateIp", () => {
  it.each([
    "127.0.0.1",
    "10.1.2.3",
    "172.16.0.1",
    "192.168.1.1",
    "169.254.169.254",
    "100.64.0.1",
    "198.18.0.1",
    "0.0.0.0",
    "224.0.0.1",
    "255.255.255.255",
    "::1",
    "::",
    "fd00::1",
    "fe80::1",
    "ff02::1",
    "::ffff:127.0.0.1",
    "::ffff:a9fe:a9fe",
    "::ffff:10.0.0.1",
    "64:ff9b::a9fe:a9fe",
    "::127.0.0.1",
    "bukan-ip",
  ])("%s → privat/diblokir", (ip) => {
    expect(isPrivateIp(ip)).toBe(true);
  });

  it.each(["8.8.8.8", "1.1.1.1", "2606:4700:4700::1111", "::ffff:8.8.8.8", "64:ff9b::808:808"])(
    "%s → publik",
    (ip) => {
      expect(isPrivateIp(ip)).toBe(false);
    },
  );
});

describe("assertSafeWebhookUrl", () => {
  it.each([
    "http://[::1]/hook",
    "http://[::ffff:a9fe:a9fe]/latest/meta-data",
    "http://[::ffff:127.0.0.1]/",
    "http://[fd12::1]/",
    "http://169.254.169.254/",
    "http://100.64.1.1/",
    "http://localhost./",
    "http://api.localhost/",
    "https://user:rahasia@example.com/hook",
  ])("menolak %s", (url) => {
    expect(() => assertSafeWebhookUrl(url)).toThrow();
  });

  it("menerima URL publik", () => {
    expect(assertSafeWebhookUrl("https://hooks.example.com/x").hostname).toBe("hooks.example.com");
  });
});

const lookupPublik: LookupAlamat = async () => [{ address: "93.184.216.34" }];

function fetchPalsu(res: Response) {
  const calls: Array<{ url: string; init?: RequestInit }> = [];
  const impl = (async (url: string | URL | Request, init?: RequestInit) => {
    calls.push({ url: String(url), init });
    return res;
  }) as unknown as typeof fetch;
  return { impl, calls };
}

describe("postWebhookAman", () => {
  it("menolak host yang resolve ke IP privat (mis. service Docker `db`)", async () => {
    const { impl, calls } = fetchPalsu(new Response(null, { status: 200 }));
    const lookup: LookupAlamat = async () => [{ address: "172.18.0.2" }];
    await expect(
      postWebhookAman("http://db:5432/", {}, { lookup, fetchImpl: impl }),
    ).rejects.toThrow("IP privat");
    expect(calls).toHaveLength(0);
  });

  it("menolak bila salah satu alamat DNS privat", async () => {
    const { impl, calls } = fetchPalsu(new Response(null, { status: 200 }));
    const lookup: LookupAlamat = async () => [{ address: "93.184.216.34" }, { address: "::1" }];
    await expect(
      postWebhookAman("https://campur.example.com/", {}, { lookup, fetchImpl: impl }),
    ).rejects.toThrow();
    expect(calls).toHaveLength(0);
  });

  it("menolak bila DNS gagal", async () => {
    const { impl } = fetchPalsu(new Response(null, { status: 200 }));
    const lookup: LookupAlamat = async () => {
      throw new Error("ENOTFOUND");
    };
    await expect(
      postWebhookAman("https://tidak-ada.example.com/", {}, { lookup, fetchImpl: impl }),
    ).rejects.toThrow("tidak dapat di-resolve");
  });

  it("tidak mengikuti redirect", async () => {
    const { impl, calls } = fetchPalsu(
      new Response(null, { status: 302, headers: { location: "http://169.254.169.254/" } }),
    );
    await expect(
      postWebhookAman("https://hooks.example.com/x", {}, { lookup: lookupPublik, fetchImpl: impl }),
    ).rejects.toThrow("redirect");
    expect(calls[0]?.init?.redirect).toBe("manual");
  });

  it("mengirim POST JSON ke URL publik", async () => {
    const { impl, calls } = fetchPalsu(new Response(null, { status: 204 }));
    const res = await postWebhookAman(
      "https://hooks.example.com/x",
      { a: 1 },
      { lookup: lookupPublik, fetchImpl: impl },
    );
    expect(res.status).toBe(204);
    expect(calls[0]?.init?.method).toBe("POST");
    expect(calls[0]?.init?.body).toBe(JSON.stringify({ a: 1 }));
  });
});

function hook(url: string): Webhook {
  return Webhook.create({
    id: "w-1",
    nama: "Uji",
    url,
    events: ["TIKET_BARU", "ANON_MASUK"],
    aktif: true,
    createdAt: new Date("2026-01-01T00:00:00Z"),
    updatedAt: new Date("2026-01-01T00:00:00Z"),
  } as Parameters<typeof Webhook.create>[0]);
}

function repoDengan(h: Webhook): IWebhookRepository {
  return {
    create: async () => h,
    findById: async () => h,
    list: async () => [h],
    update: async () => h,
    delete: async () => {},
  };
}

describe("TestWebhook", () => {
  it("redirect ke metadata ditolak sebagai ValidationError", async () => {
    const { impl } = fetchPalsu(
      new Response(null, { status: 307, headers: { location: "http://169.254.169.254/" } }),
    );
    const res = await new TestWebhook(repoDengan(hook("https://hooks.example.com/x")), {
      lookup: lookupPublik,
      fetchImpl: impl,
    }).execute("w-1");
    expect(isErr(res) && res.error.code).toBe("VALIDATION");
  });

  it("URL IPv6 loopback ditolak sebelum fetch", async () => {
    const { impl, calls } = fetchPalsu(new Response(null, { status: 200 }));
    const res = await new TestWebhook(repoDengan(hook("http://[::1]/x")), {
      lookup: lookupPublik,
      fetchImpl: impl,
    }).execute("w-1");
    expect(isErr(res)).toBe(true);
    expect(calls).toHaveLength(0);
  });

  it("endpoint publik yang membalas 200 → ok", async () => {
    const { impl } = fetchPalsu(new Response(null, { status: 200 }));
    const res = await new TestWebhook(repoDengan(hook("https://hooks.example.com/x")), {
      lookup: lookupPublik,
      fetchImpl: impl,
    }).execute("w-1");
    expect(isOk(res)).toBe(true);
  });
});

describe("dispatchWebhooks", () => {
  it("memakai waktu `at` yang diberikan dan menghitung kegagalan SSRF", async () => {
    const { impl, calls } = fetchPalsu(new Response(null, { status: 200 }));
    const at = new Date("2026-12-30T00:00:00Z");
    const ok1 = await dispatchWebhooks(
      repoDengan(hook("https://hooks.example.com/x")),
      "ANON_MASUK",
      { kategoriBebas: null },
      { at, deps: { lookup: lookupPublik, fetchImpl: impl } },
    );
    expect(ok1).toEqual({ sent: 1, failed: 0 });
    expect(JSON.parse(String(calls[0]?.init?.body)).at).toBe("2026-12-30T00:00:00.000Z");

    const gagal = await dispatchWebhooks(
      repoDengan(hook("http://[::ffff:a9fe:a9fe]/")),
      "ANON_MASUK",
      {},
      { deps: { lookup: lookupPublik, fetchImpl: impl } },
    );
    expect(gagal).toEqual({ sent: 0, failed: 1 });
  });
});

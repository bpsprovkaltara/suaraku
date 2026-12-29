import { describe, expect, it, spyOn } from "bun:test";

import type { SendNotificationInput } from "@/core/ports/INotifier";
import { ReminderNotifier } from "@/infrastructure/notifications/ReminderNotifier";

const CONFIG = { baseUrl: "https://reminder.test", apiKey: "nrk_suaraku" };

const INPUT: SendNotificationInput = {
  recipient: { menaraPegawaiId: "peg-1" },
  message: "Tiket TKT-2026-0001 sedang diproses",
  topic: "Layanan Tiket",
  priority: "urgent",
  idempotencyKey: "suaraku:tiket:t-1:pelapor:DIPROSES",
  callbackUrl: "https://suaraku.test/api/webhooks/new-reminder",
};

type Call = { url: string; init: RequestInit };

function fakeFetch(respond: () => Response | Promise<Response>): { fetchImpl: typeof fetch; calls: Call[] } {
  const calls: Call[] = [];
  const fetchImpl = (async (url: string | URL | Request, init?: RequestInit) => {
    calls.push({ url: String(url), init: init ?? {} });
    return respond();
  }) as typeof fetch;
  return { fetchImpl, calls };
}

const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { "Content-Type": "application/json" } });


describe("ReminderNotifier", () => {
  it("mengirim amplop profil aplikasi: recipient, topic, priority, kunci Bearer", async () => {
    const { fetchImpl, calls } = fakeFetch(() =>
      json({ ok: true, notification: { id: "rem-1", status: "QUEUED" } }, 201),
    );
    const res = await new ReminderNotifier(CONFIG, fetchImpl).send(INPUT);

    expect(res).toEqual({ id: "rem-1", status: "QUEUED" });
    expect(calls).toHaveLength(1);
    expect(calls[0].url).toBe("https://reminder.test/api/v1/notifications");
    expect((calls[0].init.headers as Record<string, string>).Authorization).toBe("Bearer nrk_suaraku");
    expect(calls[0].init.redirect).toBe("error");
    const body = JSON.parse(String(calls[0].init.body));
    expect(body).toEqual({
      recipient: { menaraPegawaiId: "peg-1" },
      message: INPUT.message,
      topic: "Layanan Tiket",
      priority: "urgent",
      idempotencyKey: INPUT.idempotencyKey,
      callbackUrl: INPUT.callbackUrl,
    });
    // Format lama (nomor di tingkat atas) tidak lagi dikirim.
    expect(body.phone).toBeUndefined();
  });

  it("akun lokal tetap dialamatkan lewat recipient.phone", async () => {
    const { fetchImpl, calls } = fakeFetch(() =>
      json({ ok: true, notification: { id: "rem-2", status: "QUEUED" } }),
    );
    await new ReminderNotifier(CONFIG, fetchImpl).send({ ...INPUT, recipient: { phone: "081234" } });
    expect(JSON.parse(String(calls[0].init.body)).recipient).toEqual({ phone: "081234" });
  });

  it("penolakan 400 meneruskan kode galat new-reminder saja", async () => {
    const { fetchImpl } = fakeFetch(() => json({ ok: false, error: "unknown_user" }, 400));
    await expect(new ReminderNotifier(CONFIG, fetchImpl).send(INPUT)).rejects.toThrow(
      "Enqueue notifikasi gagal: unknown_user",
    );
  });

  it("isi galat yang bukan kode tidak ikut ke pesan galat", async () => {
    const { fetchImpl } = fakeFetch(() =>
      json({ error: "Nomor 081234 <b>tidak</b> terdaftar" }, 400),
    );
    const sent = new ReminderNotifier(CONFIG, fetchImpl).send(INPUT);
    await expect(sent).rejects.toThrow("Enqueue notifikasi gagal: HTTP 400");
  });

  it("respons tanpa id notifikasi dianggap gagal", async () => {
    const { fetchImpl } = fakeFetch(() => new Response("<html>proxy</html>", { status: 502 }));
    await expect(new ReminderNotifier(CONFIG, fetchImpl).send(INPUT)).rejects.toThrow("HTTP 502");
  });

  it("gateway tak terjangkau: log tanpa nomor atau isi pesan", async () => {
    const consoleError = spyOn(console, "error").mockImplementation(() => undefined);
    try {
      const { fetchImpl } = fakeFetch(() => {
        throw new TypeError("fetch failed");
      });
      const input = { ...INPUT, recipient: { phone: "081234567890" } };
      await expect(new ReminderNotifier(CONFIG, fetchImpl).send(input)).rejects.toThrow(
        "gateway_unreachable",
      );
      const logged = consoleError.mock.calls.map((c) => String(c[0])).join("\n");
      expect(logged).toContain(INPUT.idempotencyKey);
      expect(logged).not.toContain("081234567890");
      expect(logged).not.toContain(INPUT.message);
    } finally {
      consoleError.mockRestore();
    }
  });

  it("belum dikonfigurasi: gagal tanpa memanggil jaringan", async () => {
    const { fetchImpl, calls } = fakeFetch(() => json({}));
    await expect(new ReminderNotifier(null, fetchImpl).send(INPUT)).rejects.toThrow(
      "belum dikonfigurasi",
    );
    expect(calls).toHaveLength(0);
  });

  it("pesan sensitif meneruskan sensitive: true; pesan biasa tidak membawa kolom itu", async () => {
    const { fetchImpl, calls } = fakeFetch(() => json({ ok: true, notification: { id: "n-1", status: "QUEUED" } }));
    const notifier = new ReminderNotifier(CONFIG, fetchImpl);
    await notifier.send({ ...INPUT, sensitive: true });
    await notifier.send(INPUT);
    expect(JSON.parse(String(calls[0]!.init.body)).sensitive).toBe(true);
    expect("sensitive" in JSON.parse(String(calls[1]!.init.body))).toBe(false);
  });
});

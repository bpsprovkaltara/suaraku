import { describe, expect, it } from "bun:test";

import {
  readNewReminderSendConfig,
  readNewReminderWebhookSecrets,
} from "@/infrastructure/notifications/new-reminder-config";

describe("readNewReminderSendConfig", () => {
  it("memakai kunci profil aplikasi bila tersedia", () => {
    expect(
      readNewReminderSendConfig({
        NEW_REMINDER_BASE_URL: "https://reminder.test/",
        NEW_REMINDER_API_KEY: "nrk_baru",
        REMINDER_API_URL: "https://lama.test",
        REMINDER_API_KEY: "nrk_lama",
      }),
    ).toEqual({ baseUrl: "https://reminder.test", apiKey: "nrk_baru" });
  });

  it("selama peralihan, membaca nama variabel lama", () => {
    expect(
      readNewReminderSendConfig({ REMINDER_API_URL: "https://lama.test", REMINDER_API_KEY: "nrk_lama" }),
    ).toEqual({ baseUrl: "https://lama.test", apiKey: "nrk_lama" });
  });

  it("null bila alamat atau kunci kosong, atau alamat tidak sah", () => {
    expect(readNewReminderSendConfig({})).toBeNull();
    expect(readNewReminderSendConfig({ NEW_REMINDER_BASE_URL: "https://reminder.test" })).toBeNull();
    expect(
      readNewReminderSendConfig({ NEW_REMINDER_BASE_URL: "bukan url", NEW_REMINDER_API_KEY: "nrk" }),
    ).toBeNull();
    expect(
      readNewReminderSendConfig({ NEW_REMINDER_BASE_URL: "  ", NEW_REMINDER_API_KEY: "  " }),
    ).toBeNull();
  });
});

describe("readNewReminderWebhookSecrets", () => {
  it("menerima secret profil aplikasi dan secret lama, tanpa duplikat atau kosong", () => {
    expect(
      readNewReminderWebhookSecrets({
        NEW_REMINDER_WEBHOOK_SECRET: "whsec_baru",
        REMINDER_WEBHOOK_SECRET: "lama",
      }),
    ).toEqual(["whsec_baru", "lama"]);
    expect(
      readNewReminderWebhookSecrets({ NEW_REMINDER_WEBHOOK_SECRET: "sama", REMINDER_WEBHOOK_SECRET: "sama" }),
    ).toEqual(["sama"]);
    expect(readNewReminderWebhookSecrets({ REMINDER_WEBHOOK_SECRET: " " })).toEqual([]);
  });
});

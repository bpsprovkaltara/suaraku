import { describe, expect, it } from "bun:test";

import { deriveUsernameFromEmail } from "@/core/use-cases/users/derive-username-from-email";

describe("deriveUsernameFromEmail", () => {
  it("mengambil local-part sebelum '@'", () => {
    expect(deriveUsernameFromEmail("intan.pratama@gmail.com")).toBe("intan.pratama");
  });

  it("menormalkan huruf besar dan spasi", () => {
    expect(deriveUsernameFromEmail("  Intan.Pratama@GMAIL.COM  ")).toBe("intan.pratama");
  });

  it("menerima domain apa pun, tidak dikunci ke @bps.go.id", () => {
    expect(deriveUsernameFromEmail("magang.budi@yahoo.co.id")).toBe("magang.budi");
    expect(deriveUsernameFromEmail("budi@outlook.com")).not.toBeNull();
  });

  it("menolak local-part yang tak layak jadi username", () => {
    expect(deriveUsernameFromEmail("ab@gmail.com")).toBeNull(); // < 3 karakter
    expect(deriveUsernameFromEmail("a+b@gmail.com")).toBeNull(); // '+' tak diizinkan
    expect(deriveUsernameFromEmail("intan pratama@gmail.com")).toBeNull(); // spasi
  });

  it("menolak input tanpa '@' yang jelas", () => {
    expect(deriveUsernameFromEmail("bukanemail")).toBeNull();
    expect(deriveUsernameFromEmail("@gmail.com")).toBeNull();
  });
});

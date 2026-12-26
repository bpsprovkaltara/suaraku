"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { useSession } from "next-auth/react";
import { Button } from "@/presentation/components/ui/button";
import { Input } from "@/presentation/components/ui/input";
import { Label } from "@/presentation/components/ui/label";
import { useToast } from "@/presentation/hooks/use-toast";

import { roleHome } from "@/application/rbac/home";
import { ApiClientError } from "@/presentation/lib/api-client";
import { useChangePassword } from "@/presentation/hooks/use-users";
import type { Role } from "@/core/entities/enums";
import { ALERT_IN } from "@/presentation/lib/motion-classes";

export function ChangePasswordForm() {
  const router = useRouter();
  const { data: session, update } = useSession();
  const { toast } = useToast();
  const mutation = useChangePassword();

  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const newMismatch = confirmPassword.length > 0 && newPassword !== confirmPassword;
  const newTooShort = newPassword.length > 0 && newPassword.length < 8;
  const canSubmit =
    currentPassword.length > 0 &&
    newPassword.length >= 8 &&
    confirmPassword === newPassword &&
    !mutation.isPending;

  async function handleSubmit() {
    setErrorMsg(null);
    if (newPassword !== confirmPassword) {
      setErrorMsg("Konfirmasi kata sandi tidak cocok.");
      return;
    }
    try {
      await mutation.mutateAsync({ currentPassword, newPassword });
      // Re-read claims from DB (mustChangePassword cleared server-side).
      // Do not send mustChangePassword — the JWT callback ignores client security flags.
      await update({});
      toast({ title: "Kata sandi berhasil diubah" });
      const role = (session?.user?.role ?? "PEGAWAI") as Role;
      router.push(roleHome(role));
    } catch (e) {
      const msg =
        e instanceof ApiClientError
          ? e.message
          : e instanceof Error
            ? e.message
            : "Terjadi kesalahan. Coba lagi.";
      setErrorMsg(msg);
    }
  }

  return (
    <div>
      <div className="t-field">
        <Label className="text-sm" htmlFor="cp-current">
          Kata sandi saat ini
        </Label>
        <Input
          id="cp-current"
          type="password"
          value={currentPassword}
          onChange={(e) => {
            setCurrentPassword(e.target.value);
            setErrorMsg(null);
          }}
          placeholder="Masukkan kata sandi saat ini"
          autoComplete="current-password"
        />
      </div>

      <div className="t-field">
        <Label className="text-sm" htmlFor="cp-new">
          Kata sandi baru
        </Label>
        <Input
          id="cp-new"
          type="password"
          value={newPassword}
          onChange={(e) => {
            setNewPassword(e.target.value);
            setErrorMsg(null);
          }}
          placeholder="Minimal 8 karakter"
          autoComplete="new-password"
        />
        {newTooShort && (
          <div className={`t-hintsm ${ALERT_IN}`} style={{ color: "hsl(var(--feedback-danger))" }}>
            Kata sandi minimal 8 karakter.
          </div>
        )}
        {!newTooShort && (
          <div className="t-hintsm">Min. 8 karakter.</div>
        )}
      </div>

      <div className="t-field">
        <Label className="text-sm" htmlFor="cp-confirm">
          Konfirmasi kata sandi baru
        </Label>
        <Input
          id="cp-confirm"
          type="password"
          value={confirmPassword}
          onChange={(e) => {
            setConfirmPassword(e.target.value);
            setErrorMsg(null);
          }}
          placeholder="Ulangi kata sandi baru"
          autoComplete="new-password"
        />
        {newMismatch && (
          <div className={`t-hintsm ${ALERT_IN}`} style={{ color: "hsl(var(--feedback-danger))" }}>
            Konfirmasi kata sandi tidak cocok.
          </div>
        )}
      </div>

      {errorMsg && (
        <div
          className={`t-formerr ${ALERT_IN}`}
          style={{ marginBottom: 16 }}
        >
          {errorMsg}
        </div>
      )}

      <Button
        onClick={handleSubmit}
        loading={mutation.isPending}
        disabled={!canSubmit}
      >
        Simpan Password
      </Button>
    </div>
  );
}

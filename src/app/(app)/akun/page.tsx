import { requireUser } from "@/application/auth/session";
import { ChangePasswordForm } from "./change-password-form";

export default async function AkunPage() {
  await requireUser();
  return (
    <div>
      <div className="t-pagehead">
        <h1>Pengaturan Akun</h1>
      </div>
      <div className="t-panel" style={{ maxWidth: 480 }}>
        <div className="t-panel__head">
          <span className="t-panel__title">Ganti Password</span>
        </div>
        <div style={{ padding: "18px 20px" }}>
          <ChangePasswordForm />
        </div>
      </div>
    </div>
  );
}

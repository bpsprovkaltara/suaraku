"use client";

import { useState } from "react";
import { Button } from "@/presentation/components/ui/button";
import { StatusBadge } from "@/presentation/components/ui/status-badge";
import { useToast } from "@/presentation/hooks/use-toast";

import { Icon } from "@/presentation/components/icon";
import { Modal, ModalActions } from "@/presentation/components/modal";
import { ApiClientError } from "@/presentation/lib/api-client";
import {
  useMenaraSyncStatus,
  useRunMenaraSync,
  type MenaraSyncRequest,
  type MenaraSyncStatusDTO,
} from "@/presentation/hooks/use-menara-sync";
import { ALERT_IN, FADE_IN } from "@/presentation/lib/motion-classes";

const STATUS_META: Record<MenaraSyncStatusDTO["status"], { label: string; tone: string }> = {
  IDLE: { label: "Belum pernah jalan", tone: "220 9% 46%" },
  RUNNING: { label: "Berjalan…", tone: "214 89% 45%" },
  SUCCEEDED: { label: "Berhasil", tone: "142 71% 35%" },
  FAILED: { label: "Gagal", tone: "0 72% 51%" },
};

function SummaryStat({ label, value }: { label: string; value: number }) {
  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 2 }}>
      <span style={{ fontSize: 11, color: "hsl(var(--content-tertiary))" }}>{label}</span>
      <span style={{ fontSize: 20, fontWeight: 700, fontFamily: "var(--font-mono)" }}>{value}</span>
    </div>
  );
}

/** Panel SUPERADMIN-only untuk memantau dan menjalankan sinkronisasi Menara di /pengguna. */
export function MenaraSyncPanel() {
  const { data: status, isLoading } = useMenaraSyncStatus(true);
  const runSync = useRunMenaraSync();
  const { toast } = useToast();
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const busy = status?.status === "RUNNING" || runSync.isPending;

  async function run(body: MenaraSyncRequest, successMsg: string) {
    setError(null);
    try {
      await runSync.mutateAsync(body);
      toast({ title: successMsg });
    } catch (e) {
      const message = e instanceof ApiClientError ? e.message : "Terjadi kesalahan, coba lagi.";
      setError(message);
      toast({ title: "Sinkronisasi Menara gagal", description: message });
    } finally {
      setConfirmOpen(false);
    }
  }

  if (isLoading || !status) {
    return (
      <div className="t-panel" style={{ padding: 18, marginBottom: 16 }}>
        Memuat status sinkronisasi Menara…
      </div>
    );
  }

  const meta = STATUS_META[status.status];
  const summary = status.summary;
  // Pratinjau tidak menyimpan konflik, jadi hasilnya dibaca dari ringkasannya sendiri.
  const conflicts = summary?.dryRun ? summary.conflicts : status.conflicts;

  return (
    <div className="t-panel" style={{ marginBottom: 16 }}>
      <div className="t-panel__head" style={{ flexWrap: "wrap" }}>
        <div style={{ display: "flex", alignItems: "center", gap: 8, flexWrap: "wrap" }}>
          <span className="t-panel__title">Sinkronisasi Menara</span>
          <StatusBadge tone={meta.tone} className="px-2 py-0.5 text-[11px]">
            {meta.label}
          </StatusBadge>
          {status.isStale && status.status !== "RUNNING" && (
            <StatusBadge tone="38 92% 46%" className="px-2 py-0.5 text-[11px]">
              Data usang
            </StatusBadge>
          )}
          {status.readOnly && (
            <StatusBadge tone="220 9% 46%" className="px-2 py-0.5 text-[11px]">
              Profil dikelola Menara
            </StatusBadge>
          )}
        </div>
        <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
          <Button
            variant="outline"
            size="sm"
            disabled={busy}
            onClick={() => run({ mode: "snapshot", dryRun: true }, "Pratinjau selesai")}
          >
            <Icon name="eye" size={14} /> Pratinjau
          </Button>
          <Button
            variant="outline"
            size="sm"
            disabled={busy || status.cursor === null}
            title={status.cursor === null ? "Jalankan snapshot awal lebih dulu" : undefined}
            onClick={() => run({ mode: "incremental" }, "Sinkronisasi selesai")}
          >
            <Icon name="check" size={14} /> Sinkronkan
          </Button>
          <Button size="sm" disabled={busy} onClick={() => setConfirmOpen(true)}>
            <Icon name="database" size={14} /> Snapshot Penuh
          </Button>
        </div>
      </div>

      <div style={{ padding: 18 }}>
        {error && (
          <div
            className={ALERT_IN}
            style={{
              marginBottom: 12,
              padding: "8px 12px",
              borderRadius: 8,
              background: "hsl(var(--feedback-error) / .1)",
              color: "hsl(var(--feedback-error))",
              fontSize: 13,
            }}
          >
            {error}
          </div>
        )}
        {!status.lastError && !summary && (
          <p style={{ color: "hsl(var(--content-tertiary))", fontSize: 13 }}>
            Belum ada sinkronisasi. Jalankan Pratinjau untuk melihat dampaknya, lalu Snapshot Penuh
            untuk sinkronisasi pertama.
          </p>
        )}
        {status.lastError && (
          <p style={{ color: "hsl(var(--feedback-error))", fontSize: 13, marginBottom: 12 }}>
            Kegagalan terakhir: {status.lastError}
          </p>
        )}

        {summary && (
          <div className={FADE_IN}>
            <div
              style={{
                display: "grid",
                gridTemplateColumns: "repeat(auto-fit, minmax(110px, 1fr))",
                gap: 14,
                marginBottom: 12,
              }}
            >
              <SummaryStat label="Akun baru" value={summary.created} />
              <SummaryStat label="Tertaut" value={summary.linked} />
              <SummaryStat label="Diperbarui" value={summary.updated} />
              <SummaryStat label="Dinonaktifkan" value={summary.deactivated} />
              <SummaryStat label="Diaktifkan lagi" value={summary.reactivated ?? 0} />
              <SummaryStat label="Tidak berubah" value={summary.unchanged} />
              <SummaryStat label="Dilewati" value={summary.skipped} />
              <SummaryStat label="Username berubah" value={summary.usernameChanged} />
              <SummaryStat label="Butuh tinjauan" value={summary.needsReview} />
              <SummaryStat label="Konflik" value={conflicts.length} />
            </div>

            {summary.created > 0 && (
              <p style={{ fontSize: 12.5, color: "hsl(var(--content-tertiary))", marginBottom: 8 }}>
                Akun baru dibuat dengan peran Pegawai dan password acak yang tidak ditampilkan. Kirim
                password lewat <em>Reset password WhatsApp</em> agar pengguna dapat masuk.
              </p>
            )}
            {summary.usernameChanged > 0 && (
              <p style={{ fontSize: 12.5, color: "hsl(var(--content-tertiary))", marginBottom: 8 }}>
                Username mengikuti email Menara. Pengguna yang username-nya berubah harus memakai
                username baru saat login.
              </p>
            )}

            {conflicts.length > 0 && (
              <div style={{ marginTop: 8 }}>
                <div style={{ fontSize: 12, fontWeight: 700, marginBottom: 6 }}>
                  Konflik perlu ditinjau
                </div>
                <ul style={{ paddingLeft: 18, margin: 0, display: "flex", flexDirection: "column", gap: 4 }}>
                  {conflicts.map((c, i) => (
                    <li key={`${c.menaraPegawaiId}-${i}`} style={{ fontSize: 12.5 }}>
                      NIP {c.nip} — {c.alasan}
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </div>
        )}
      </div>

      <Modal
        open={confirmOpen}
        onClose={() => !runSync.isPending && setConfirmOpen(false)}
        title="Snapshot Penuh Menara"
        icon="alert"
        footer={
          <ModalActions
            onCancel={() => setConfirmOpen(false)}
            onConfirm={() => run({ mode: "snapshot", confirm: true }, "Snapshot penuh selesai")}
            confirmLabel="Ya, Jalankan Snapshot"
            busy={runSync.isPending}
          />
        }
      >
        <p>
          Tindakan ini menarik seluruh data pegawai dari Menara dan dapat <strong>membuat</strong>{" "}
          maupun <strong>menonaktifkan</strong> banyak akun sekaligus. Jalankan Pratinjau terlebih
          dahulu bila belum yakin dengan dampaknya.
        </p>
      </Modal>
    </div>
  );
}

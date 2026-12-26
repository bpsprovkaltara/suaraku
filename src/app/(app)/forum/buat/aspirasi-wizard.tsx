"use client";

import Link from "next/link";
import { useEffect, useMemo, useState, type DragEvent, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/presentation/components/ui/button";
import { Input } from "@/presentation/components/ui/input";
import { Label } from "@/presentation/components/ui/label";
import { Textarea } from "@/presentation/components/ui/textarea";

import {
  formatBytes,
  MAX_ATTACHMENTS_PER_TICKET,
  validateAttachmentInput,
} from "@/core/services/tickets/attachment-policy";
import { Icon } from "@/presentation/components/icon";
import { uploadAspirasiAttachmentFile, useCreateAspirasi } from "@/presentation/hooks/use-aspirasi";
import { SwitchReveal } from "@/presentation/components/switch-reveal";
import { ALERT_IN } from "@/presentation/lib/motion-classes";

const STEPS = ["Detail", "Tinjau"] as const;
const ATTACHMENT_ACCEPT =
  "image/jpeg,image/png,image/gif,image/webp,.pdf,.doc,.docx,.xls,.xlsx";

function getErrorMessage(error: unknown): string {
  return error instanceof Error ? error.message : "Terjadi kesalahan. Coba lagi.";
}

function fileKey(file: File): string {
  return `${file.name}-${file.size}-${file.lastModified}`;
}

function useAttachmentPreviewUrls(files: File[]): Map<string, string> {
  const imageFiles = useMemo(
    () => files.filter((file) => file.type.startsWith("image/")),
    [files],
  );

  const previewUrls = useMemo(() => {
    const next = new Map<string, string>();
    for (const file of imageFiles) {
      next.set(fileKey(file), URL.createObjectURL(file));
    }
    return next;
  }, [imageFiles]);

  useEffect(() => {
    return () => {
      for (const url of previewUrls.values()) URL.revokeObjectURL(url);
    };
  }, [previewUrls]);

  return previewUrls;
}

function ReviewAttachmentList({
  files,
  previewUrls,
}: {
  files: File[];
  previewUrls: Map<string, string>;
}) {
  const images = files.filter((f) => previewUrls.has(fileKey(f)));
  const docs = files.filter((f) => !previewUrls.has(fileKey(f)));

  return (
    <div className="t-review-attach-wrap">
      {images.length > 0 && (
        <div className="t-review-img-grid">
          {images.map((file) => {
            const url = previewUrls.get(fileKey(file))!;
            return (
              <div key={fileKey(file)} className="t-review-img-item">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={url} alt={file.name} className="t-review-img-thumb" />
                <span className="t-review-img-name">{file.name}</span>
              </div>
            );
          })}
        </div>
      )}
      {docs.length > 0 && (
        <ul className="t-attach-list t-review-attach-list">
          {docs.map((file) => (
            <li key={fileKey(file)} className="t-attach-item">
              <div className="t-attach-item__link" style={{ cursor: "default" }}>
                <span className="t-attach-icon">
                  <Icon name="fileText" size={18} />
                </span>
                <span className="t-attach-item__meta">
                  <span className="t-attach-item__name">{file.name}</span>
                  <span className="t-attach-item__sub">{formatBytes(file.size)}</span>
                </span>
              </div>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

export function AspirasiWizard() {
  const router = useRouter();
  const [step, setStep] = useState(0);
  const [judul, setJudul] = useState("");
  const [deskripsi, setDeskripsi] = useState("");
  const [lokasi, setLokasi] = useState("");
  const [pendingFiles, setPendingFiles] = useState<File[]>([]);
  const [attachmentError, setAttachmentError] = useState<string | null>(null);
  const [dragOver, setDragOver] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const createAspirasi = useCreateAspirasi();

  const step1Valid = judul.trim().length >= 5 && deskripsi.trim().length >= 15;
  const attachmentPreviewUrls = useAttachmentPreviewUrls(pendingFiles);

  function addPendingFiles(incoming: File[]) {
    if (incoming.length === 0) return;
    setAttachmentError(null);

    const next = [...pendingFiles];
    for (const file of incoming) {
      const validationMsg = validateAttachmentInput({
        namaFile: file.name,
        mime: file.type || "application/octet-stream",
        size: file.size,
      });
      if (validationMsg) {
        setAttachmentError(validationMsg);
        return;
      }
      if (next.length >= MAX_ATTACHMENTS_PER_TICKET) {
        setAttachmentError(`Maksimal ${MAX_ATTACHMENTS_PER_TICKET} lampiran per aspirasi.`);
        return;
      }
      const duplicate = next.some(
        (f) => f.name === file.name && f.size === file.size && f.lastModified === file.lastModified,
      );
      if (!duplicate) next.push(file);
    }
    setPendingFiles(next);
  }

  function removePendingFile(index: number) {
    setPendingFiles((prev) => prev.filter((_, i) => i !== index));
    setAttachmentError(null);
  }

  function handleAttachmentInputChange(event: React.ChangeEvent<HTMLInputElement>) {
    addPendingFiles(Array.from(event.target.files ?? []));
    event.target.value = "";
  }

  function handleAttachmentDrop(event: DragEvent<HTMLLabelElement>) {
    event.preventDefault();
    setDragOver(false);
    addPendingFiles(Array.from(event.dataTransfer.files ?? []));
  }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);
    try {
      const created = await createAspirasi.mutateAsync({
        judul,
        deskripsi,
        lokasi: lokasi.trim() || null,
      });

      for (const file of pendingFiles) {
        try {
          await uploadAspirasiAttachmentFile(created.kode, file);
        } catch {
          break;
        }
      }

      router.push(`/forum/${created.kode}`);
    } catch (err) {
      setError(getErrorMessage(err));
    }
  }

  return (
    <div className="t-wizard">
      {step === 0 ? (
        <Link href="/forum" className="t-back">
          <Icon name="arrowLeft" size={16} /> Kembali
        </Link>
      ) : (
        <button type="button" className="t-back" onClick={() => setStep(0)}>
          <Icon name="arrowLeft" size={16} /> Kembali
        </button>
      )}
      <div className="t-pagehead">
        <h1>Buat Aspirasi</h1>
        <p>Sampaikan aspirasi Anda untuk didukung dan didiskusikan bersama.</p>
      </div>

      {/* step indicator */}
      <div className="t-steps">
        {STEPS.map((label, i) => (
          <div key={label} style={{ display: "contents" }}>
            <div className={`t-step${i === step ? " is-active" : i < step ? " is-done" : ""}`}>
              <span className="t-step__num">{i < step ? <Icon name="check" size={14} /> : i + 1}</span>
              <span className="t-step__lbl">{label}</span>
            </div>
            {i < STEPS.length - 1 && (
              <span className={`t-step__line${i < step ? " is-done" : ""}`} />
            )}
          </div>
        ))}
      </div>

      <SwitchReveal switchKey={step}>
        {/* Step 1 — detail */}
        {step === 0 && (
          <>
            <div className="t-field">
              <Label className="text-sm" htmlFor="a-judul">
                Judul ringkas
              </Label>
              <Input
                id="a-judul"
                value={judul}
                onChange={(e) => setJudul(e.target.value)}
                placeholder="mis. Tambah dispenser air di lantai 2"
              />
              <div className="t-hintsm">Minimal 5 karakter.</div>
            </div>

            <div className="t-field">
              <Label className="text-sm" htmlFor="a-desk">
                Deskripsi
              </Label>
              <Textarea
                className="text-sm"
                id="a-desk"
                value={deskripsi}
                onChange={(e) => setDeskripsi(e.target.value)}
                placeholder="Jelaskan aspirasi Anda selengkap mungkin…"
              />
              <div className="t-hintsm">Minimal 15 karakter.</div>
            </div>

            <div className="t-field">
              <Label className="text-sm" htmlFor="a-lok">
                Lokasi <span style={{ fontWeight: 400 }}>(opsional)</span>
              </Label>
              <Input
                id="a-lok"
                value={lokasi}
                onChange={(e) => setLokasi(e.target.value)}
                placeholder="mis. Lantai 2, area pantry"
              />
            </div>

            <div className="t-field">
              <Label className="text-sm">
                Lampiran <span style={{ fontWeight: 400 }}>(opsional)</span>
              </Label>
              <label
                htmlFor="a-attach"
                className={`t-dropzone${dragOver ? " is-active" : ""}`}
                onDragOver={(event) => {
                  event.preventDefault();
                  setDragOver(true);
                }}
                onDragLeave={() => setDragOver(false)}
                onDrop={handleAttachmentDrop}
              >
                <input
                  id="a-attach"
                  type="file"
                  multiple
                  accept={ATTACHMENT_ACCEPT}
                  className="sr-only"
                  onChange={handleAttachmentInputChange}
                />
                <span style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 8 }}>
                  <span
                    style={{
                      width: 40,
                      height: 40,
                      borderRadius: "50%",
                      background: "hsl(var(--brand-primary) / .1)",
                      color: "hsl(var(--brand-primary))",
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "center",
                    }}
                  >
                    <Icon name="paperclip" size={18} />
                  </span>
                  <span style={{ fontWeight: 600, color: "hsl(var(--content-primary))" }}>
                    Unggah dokumen atau foto
                  </span>
                  <span style={{ fontSize: 12, color: "hsl(var(--content-secondary))" }}>
                    PDF, Word, Excel, atau gambar (JPG/PNG). Maks. 10 MB per berkas.
                  </span>
                </span>
              </label>
              {attachmentError && (
                <div style={{ fontSize: 12, color: "hsl(var(--feedback-danger))", marginTop: 8 }}>
                  {attachmentError}
                </div>
              )}
              {pendingFiles.length > 0 && (
                <ul className="t-attach-list" style={{ marginTop: 12 }}>
                  {pendingFiles.map((file, index) => (
                    <li key={fileKey(file)} className="t-attach-item">
                      <div className="t-attach-item__link" style={{ cursor: "default" }}>
                        <span className="t-attach-icon">
                          <Icon name="fileText" size={18} />
                        </span>
                        <span className="t-attach-item__meta">
                          <span className="t-attach-item__name">{file.name}</span>
                          <span className="t-attach-item__sub">{formatBytes(file.size)}</span>
                        </span>
                        <button
                          type="button"
                          className="t-attach-action"
                          aria-label={`Hapus ${file.name}`}
                          onClick={() => removePendingFile(index)}
                        >
                          <Icon name="x" size={14} />
                          Hapus
                        </button>
                      </div>
                    </li>
                  ))}
                </ul>
              )}
            </div>

            <div className="t-wizard__foot">
              <span />
              <Button type="button" disabled={!step1Valid} onClick={() => setStep(1)}>
                Tinjau <Icon name="chevronRight" size={16} />
              </Button>
            </div>
          </>
        )}

        {/* Step 2 — review & submit */}
        {step === 1 && (
          <form onSubmit={submit}>
            <div className="t-review">
              <div className="t-review__row">
                <span className="t-review__k">Judul</span>
                <span className="t-review__v">{judul}</span>
              </div>
              {lokasi.trim() && (
                <div className="t-review__row">
                  <span className="t-review__k">Lokasi</span>
                  <span className="t-review__v">{lokasi}</span>
                </div>
              )}
              <div className="t-review__row">
                <span className="t-review__k">Deskripsi</span>
                <span className="t-review__v" style={{ whiteSpace: "pre-wrap" }}>
                  {deskripsi}
                </span>
              </div>
              {pendingFiles.length > 0 && (
                <div className="t-review__row t-review__row--stack">
                  <span className="t-review__k">Lampiran</span>
                  <span className="t-review__v">
                    {pendingFiles.length} berkas
                    <ReviewAttachmentList files={pendingFiles} previewUrls={attachmentPreviewUrls} />
                  </span>
                </div>
              )}
            </div>

            {error && (
              <div className={ALERT_IN} style={{ marginTop: 12, fontSize: 13, color: "hsl(var(--feedback-danger))" }}>
                {error}
              </div>
            )}

            <div className="t-wizard__foot">
              <Button type="button" variant="ghost" onClick={() => setStep(0)} disabled={createAspirasi.isPending}>
                <Icon name="chevronLeft" size={16} /> Kembali
              </Button>
              <Button type="submit" loading={createAspirasi.isPending}>
                <Icon name="send" size={15} /> Kirim Aspirasi
              </Button>
            </div>
          </form>
        )}
      </SwitchReveal>
    </div>
  );
}

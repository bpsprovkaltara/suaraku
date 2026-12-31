"use client";

import { useEffect, useMemo, useReducer, useState } from "react";
import { Button } from "@/presentation/components/ui/button";
import { Checkbox } from "@/presentation/components/ui/checkbox";
import { ConfirmDialog } from "@/presentation/components/ui/confirm-action-dialog";
import { Input } from "@/presentation/components/ui/input";
import { Label } from "@/presentation/components/ui/label";
import { PageHeader } from "@/presentation/components/ui/page-header";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/presentation/components/ui/select";
import { Textarea } from "@/presentation/components/ui/textarea";

import { MotionTableBody, MotionTableRow } from "@/presentation/components/motion-table";
import { fadeInUp, staggerContainer, transitionMedium } from "@/presentation/lib/motion";
import { Drawer } from "@/presentation/components/drawer";
import { DataTableCard } from "@/presentation/components/patterns/data-table-card";
import { Table, TableCell, TableHead, TableHeader, TableRow } from "@/presentation/components/ui/table";
import { TableEmpty } from "@/presentation/components/ui/table-empty";
import { Icon } from "@/presentation/components/icon";
import { ListSkeleton } from "@/presentation/components/skeleton";
import { TablePagination } from "@/presentation/components/ui/table-pagination";
import { ApiClientError } from "@/presentation/lib/api-client";
import { DEFAULT_PAGE_SIZE } from "@/presentation/lib/constants";
import { shouldShowTablePagination } from "@/presentation/lib/design-system-adapters";
import {
  useKategoriList,
  useCreateKategori,
  useUpdateKategori,
  useDeleteKategori,
  useToggleKategori,
  type KategoriDTO,
} from "@/presentation/hooks/use-kategori";
import { useBidangList } from "@/presentation/hooks/use-bidang";
import { labelDurasiJam, SLA_JAM_MAKS } from "@/core/services/tickets/sla-policy";

// ─── Slug derivation ────────────────────────────────────────────────────────

function deriveSlug(label: string): string {
  return label
    .toLowerCase()
    .replace(/[\s_]+/g, "-")
    .replace(/[^a-z0-9-]/g, "")
    .replace(/-+/g, "-")
    .slice(0, 40);
}

// ─── Form state ─────────────────────────────────────────────────────────────

type FormState = {
  label: string;
  slug: string;
  slugTouched: boolean;
  bidangId: string;
  deskripsi: string;
  icon: string;
  slaJam: string;
  aktif: boolean;
  errorMsg: string | null;
};

type FormAction =
  | { type: "reset_create" }
  | { type: "reset_edit"; payload: KategoriDTO }
  | { type: "set_label"; value: string }
  | { type: "set_slug"; value: string }
  | { type: "set_bidangId"; value: string }
  | { type: "set_deskripsi"; value: string }
  | { type: "set_icon"; value: string }
  | { type: "set_slaJam"; value: string }
  | { type: "set_aktif"; value: boolean }
  | { type: "set_error"; msg: string | null };

function emptyForm(): FormState {
  return {
    label: "",
    slug: "",
    slugTouched: false,
    bidangId: "",
    deskripsi: "",
    icon: "",
    slaJam: "",
    aktif: true,
    errorMsg: null,
  };
}

function formReducer(state: FormState, action: FormAction): FormState {
  switch (action.type) {
    case "reset_create":
      return emptyForm();
    case "reset_edit":
      return {
        label: action.payload.label,
        slug: action.payload.slug,
        slugTouched: true,
        bidangId: action.payload.bidangId,
        deskripsi: action.payload.deskripsi ?? "",
        icon: action.payload.icon ?? "",
        slaJam: action.payload.slaJam === null ? "" : String(action.payload.slaJam),
        aktif: action.payload.aktif,
        errorMsg: null,
      };
    case "set_label": {
      const newSlug = !state.slugTouched
        ? deriveSlug(action.value)
        : state.slug;
      return { ...state, label: action.value, slug: newSlug, errorMsg: null };
    }
    case "set_slug":
      return {
        ...state,
        slug: action.value,
        slugTouched: true,
        errorMsg: null,
      };
    case "set_bidangId":
      return { ...state, bidangId: action.value, errorMsg: null };
    case "set_deskripsi":
      return { ...state, deskripsi: action.value, errorMsg: null };
    case "set_icon":
      return { ...state, icon: action.value, errorMsg: null };
    case "set_slaJam":
      return { ...state, slaJam: action.value, errorMsg: null };
    case "set_aktif":
      return { ...state, aktif: action.value };
    case "set_error":
      return { ...state, errorMsg: action.msg };
    default:
      return state;
  }
}

const SLUG_RE = /^[a-z0-9-]+$/;
const PAGE_SIZE = DEFAULT_PAGE_SIZE;

function isFormValid(s: FormState): boolean {
  if (!s.label.trim() || s.label.trim().length > 80) return false;
  if (s.slug.length < 2 || s.slug.length > 40 || !SLUG_RE.test(s.slug))
    return false;
  if (!s.bidangId) return false;
  if (s.deskripsi.length > 400) return false;
  if (s.icon.length > 40) return false;
  if (parseSlaJam(s.slaJam) === undefined) return false;
  return true;
}

/** "" → null (tanpa SLA); bilangan bulat 1..maks → angka; selain itu undefined (tidak sah). */
function parseSlaJam(raw: string): number | null | undefined {
  const v = raw.trim();
  if (!v) return null;
  if (!/^\d+$/.test(v)) return undefined;
  const n = Number(v);
  return n >= 1 && n <= SLA_JAM_MAKS ? n : undefined;
}

// ─── Main component ──────────────────────────────────────────────────────────

type ModalMode = "create" | "edit" | "delete" | null;

export function KategoriManagement() {
  // Data
  const { data: allKategori, isLoading, isError, error } = useKategoriList();
  const { data: bidangList = [] } = useBidangList();

  const bidangMap = useMemo(() => {
    const m = new Map<string, string>();
    for (const b of bidangList) m.set(b.id, b.label);
    return m;
  }, [bidangList]);

  // Mutations
  const createMutation = useCreateKategori();
  const [selectedForEdit, setSelectedForEdit] = useState<KategoriDTO | null>(
    null,
  );
  const updateMutation = useUpdateKategori(selectedForEdit?.id ?? "");
  const deleteMutation = useDeleteKategori();
  const toggleMutation = useToggleKategori();

  // Modal
  const [modalMode, setModalMode] = useState<ModalMode>(null);
  const [deleteTarget, setDeleteTarget] = useState<KategoriDTO | null>(null);
  const [deleteError, setDeleteError] = useState<string | null>(null);

  // Form
  const [form, dispatch] = useReducer(formReducer, emptyForm());

  const [page, setPage] = useState(1);

  // Reset form when create/edit modal opens
  useEffect(() => {
    if (modalMode === "create") {
      dispatch({ type: "reset_create" });
      createMutation.reset();
    } else if (modalMode === "edit" && selectedForEdit) {
      dispatch({ type: "reset_edit", payload: selectedForEdit });
      updateMutation.reset();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [modalMode, selectedForEdit?.id]);

  const shown = allKategori ?? [];
  const total = shown.length;
  const totalPages = Math.max(1, Math.ceil(total / PAGE_SIZE));
  const safePage = Math.min(page, totalPages);
  const paged = shown.slice((safePage - 1) * PAGE_SIZE, safePage * PAGE_SIZE);

  // ── Handlers ──────────────────────────────────────────────────────────────

  function openCreate() {
    setSelectedForEdit(null);
    setModalMode("create");
  }

  function openEdit(row: KategoriDTO) {
    setSelectedForEdit(row);
    setModalMode("edit");
  }

  function openDelete(row: KategoriDTO) {
    setDeleteTarget(row);
    setDeleteError(null);
    deleteMutation.reset();
    setModalMode("delete");
  }

  function closeModal() {
    setModalMode(null);
  }

  async function handleSave() {
    dispatch({ type: "set_error", msg: null });
    const payload = {
      label: form.label.trim(),
      slug: form.slug,
      bidangId: form.bidangId,
      deskripsi: form.deskripsi.trim() || null,
      icon: form.icon.trim() || null,
      slaJam: parseSlaJam(form.slaJam) ?? null,
      aktif: form.aktif,
    };
    try {
      if (modalMode === "create") {
        await createMutation.mutateAsync(payload);
      } else if (modalMode === "edit" && selectedForEdit) {
        await updateMutation.mutateAsync(payload);
      }
      closeModal();
    } catch (e) {
      const msg =
        e instanceof ApiClientError
          ? e.message
          : e instanceof Error
            ? e.message
            : "Terjadi kesalahan. Coba lagi.";
      dispatch({ type: "set_error", msg });
    }
  }

  async function handleDelete() {
    if (!deleteTarget) return false;
    setDeleteError(null);
    try {
      await deleteMutation.mutateAsync(deleteTarget.id);
      closeModal();
      return true;
    } catch (e) {
      const msg =
        e instanceof ApiClientError
          ? e.message
          : e instanceof Error
            ? e.message
            : "Terjadi kesalahan. Coba lagi.";
      setDeleteError(msg);
      return false;
    }
  }

  // ── Render ────────────────────────────────────────────────────────────────

  const slaParsed = parseSlaJam(form.slaJam);

  const isPendingSave =
    modalMode === "create"
      ? createMutation.isPending
      : updateMutation.isPending;

  const formFooter = (
    <>
      <Button variant="ghost" onClick={closeModal} disabled={isPendingSave}>
        Batal
      </Button>
      <Button
        onClick={handleSave}
        loading={isPendingSave}
        disabled={!isFormValid(form) || isPendingSave}
      >
        Simpan
      </Button>
    </>
  );

  return (
    <div className="t-daftar">
      {/* Page header */}
      <div className="mb-[22px]">
        <PageHeader
          title="Manajemen Kategori"
          description={
            allKategori
              ? `Kelola kategori tiket yang tersedia untuk setiap bidang. — ${allKategori.length} kategori terdaftar.`
              : "Kelola kategori tiket yang tersedia untuk setiap bidang."
          }
          action={
            <Button onClick={openCreate}>
              <Icon name="plus" size={15} /> Tambah Kategori
            </Button>
          }
        />
      </div>

      {/* Table */}
      {isLoading ? (
        <ListSkeleton rows={6} />
      ) : isError ? (
        <div className="t-empty">
          {error instanceof Error ? error.message : "Gagal memuat data."}
        </div>
      ) : (
        <DataTableCard
          footer={
            shouldShowTablePagination({ total, pageSize: PAGE_SIZE, loading: isLoading, error: isError }) && (
              <TablePagination
                page={safePage}
                pageSize={PAGE_SIZE}
                total={total}
                onPageChange={setPage}
              />
            )
          }
        >
          <Table className="t-mtable">
            <TableHeader>
              <TableRow>
                <TableHead>Label</TableHead>
                <TableHead>Slug</TableHead>
                <TableHead>Bidang</TableHead>
                <TableHead>Target SLA</TableHead>
                <TableHead>Status</TableHead>
                <TableHead>Aksi</TableHead>
              </TableRow>
            </TableHeader>
            <MotionTableBody variants={staggerContainer} initial="initial" animate="animate">
              {total === 0 && <TableEmpty colSpan={6} title="Belum ada kategori" />}
              {paged.map((row) => {
                const isTogglePending =
                  toggleMutation.isPending &&
                  toggleMutation.variables?.id === row.id;

                return (
                  <MotionTableRow key={row.id} variants={fadeInUp} transition={transitionMedium}>
                    {/* LABEL */}
                    <TableCell style={{ fontWeight: 600 }}>{row.label}</TableCell>

                    {/* SLUG */}
                    <TableCell
                      style={{
                        fontFamily: "var(--font-mono)",
                        fontSize: 12,
                        color: "hsl(var(--content-tertiary))",
                      }}
                    >
                      {row.slug}
                    </TableCell>

                    {/* BIDANG */}
                    <TableCell>{bidangMap.get(row.bidangId) ?? row.bidangId}</TableCell>

                    {/* TARGET SLA */}
                    <TableCell
                      style={{
                        whiteSpace: "nowrap",
                        color: row.slaJam === null ? "hsl(var(--content-tertiary))" : undefined,
                      }}
                    >
                      {row.slaJam === null ? "Tanpa SLA" : labelDurasiJam(row.slaJam)}
                    </TableCell>

                    {/* STATUS — clickable toggle pill */}
                    <TableCell>
                      <button
                        type="button"
                        className="t-rolebadge"
                        onClick={() =>
                          !isTogglePending &&
                          toggleMutation.mutate({
                            id: row.id,
                            aktif: !row.aktif,
                          })
                        }
                        disabled={isTogglePending}
                        aria-label={
                          row.aktif
                            ? "Nonaktifkan kategori"
                            : "Aktifkan kategori"
                        }
                        style={{
                          cursor: isTogglePending ? "wait" : "pointer",
                          background: row.aktif
                            ? "hsl(var(--feedback-success) / .12)"
                            : "hsl(var(--surface-sunken))",
                          color: row.aktif
                            ? "hsl(var(--feedback-success))"
                            : "hsl(var(--content-tertiary))",
                          border: "none",
                          opacity: isTogglePending ? 0.6 : 1,
                          transition: "all 150ms",
                        }}
                      >
                        {row.aktif ? "Aktif" : "Nonaktif"}
                      </button>
                    </TableCell>

                    {/* AKSI */}
                    <TableCell>
                      <div style={{ display: "flex", gap: 6 }}>
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => openEdit(row)}
                          aria-label={`Edit ${row.label}`}
                        >
                          <Icon name="edit" size={15} />
                        </Button>
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => openDelete(row)}
                          aria-label={`Hapus ${row.label}`}
                          style={{ color: "hsl(var(--feedback-danger))" }}
                        >
                          <Icon name="trash" size={15} />
                        </Button>
                      </div>
                    </TableCell>
                  </MotionTableRow>
                );
              })}
            </MotionTableBody>
          </Table>
        </DataTableCard>
      )}

      {/* Create / Edit drawer */}
      <Drawer
        open={modalMode === "create" || modalMode === "edit"}
        onClose={closeModal}
        icon="tag"
        title={modalMode === "create" ? "Tambah Kategori" : "Ubah Kategori"}
        desc={
          modalMode === "create"
            ? "Isi data kategori baru."
            : "Perbarui data kategori."
        }
        footer={formFooter}
      >
        {/* Label */}
        <div className="t-field">
          <Label className="text-sm" htmlFor="kf-label">
            Label{" "}
            <span style={{ color: "hsl(var(--feedback-danger))" }}>*</span>
          </Label>
          <Input
            id="kf-label"
            value={form.label}
            onChange={(e) =>
              dispatch({ type: "set_label", value: e.target.value })
            }
            placeholder="mis. Pengadaan Barang"
            maxLength={80}
            autoComplete="off"
          />
        </div>

        {/* Slug */}
        <div className="t-field">
          <Label className="text-sm" htmlFor="kf-slug">
            Slug <span style={{ color: "hsl(var(--feedback-danger))" }}>*</span>
          </Label>
          <Input
            id="kf-slug"
            value={form.slug}
            onChange={(e) =>
              dispatch({ type: "set_slug", value: e.target.value })
            }
            placeholder="mis. pengadaan-barang"
            maxLength={40}
            autoComplete="off"
          />
          <div className="t-hintsm">
            Hanya huruf kecil, angka, dan tanda hubung. 2–40 karakter.
          </div>
        </div>

        {/* Bidang */}
        <div className="t-field">
          <Label className="text-sm" htmlFor="kf-bidang">
            Bidang Penanggung Jawab{" "}
            <span style={{ color: "hsl(var(--feedback-danger))" }}>*</span>
          </Label>
          <Select
            value={form.bidangId || undefined}
            onValueChange={(v) => dispatch({ type: "set_bidangId", value: v })}
          >
            <SelectTrigger>
              <SelectValue placeholder="Pilih bidang penanggung jawab" />
            </SelectTrigger>
            <SelectContent>
              {bidangList.map((b) => (
                <SelectItem key={b.id} value={b.id}>
                  {b.label} — {b.namaLengkap}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        {/* Deskripsi */}
        <div className="t-field">
          <Label className="text-sm" htmlFor="kf-deskripsi">
            Deskripsi (opsional)
          </Label>
          <Textarea
            className="text-sm"
            id="kf-deskripsi"
            value={form.deskripsi}
            onChange={(e) =>
              dispatch({ type: "set_deskripsi", value: e.target.value })
            }
            placeholder="Keterangan singkat tentang kategori ini…"
            maxLength={400}
          />
        </div>

        {/* Target SLA */}
        <div className="t-field">
          <Label className="text-sm" htmlFor="kf-sla">
            Target penyelesaian (jam, opsional)
          </Label>
          <Input
            id="kf-sla"
            type="number"
            inputMode="numeric"
            min={1}
            max={SLA_JAM_MAKS}
            step={1}
            value={form.slaJam}
            onChange={(e) => dispatch({ type: "set_slaJam", value: e.target.value })}
            placeholder="mis. 24"
            aria-invalid={slaParsed === undefined}
          />
          <div className="t-hintsm">
            {slaParsed === undefined
              ? `Isi bilangan bulat 1–${SLA_JAM_MAKS} jam (maksimal 90 hari).`
              : slaParsed === null
                ? "Kosongkan bila kategori tanpa SLA."
                : `${labelDurasiJam(slaParsed)}. Petugas diingatkan saat tenggat dekat dan sesudah terlewat.`}{" "}
            Perubahan hanya berlaku untuk tiket baru.
          </div>
        </div>

        {/* Icon */}
        <div className="t-field">
          <Label className="text-sm" htmlFor="kf-icon">
            Ikon (opsional)
          </Label>
          <Input
            id="kf-icon"
            value={form.icon}
            onChange={(e) =>
              dispatch({ type: "set_icon", value: e.target.value })
            }
            placeholder="mis. tag"
            maxLength={40}
            autoComplete="off"
          />
        </div>

        {/* Aktif checkbox */}
        <div
          style={{
            display: "flex",
            alignItems: "center",
            gap: 10,
            marginBottom: 18,
          }}
        >
          <Checkbox
            id="kf-aktif"
            checked={form.aktif}
            onCheckedChange={(checked) =>
              dispatch({ type: "set_aktif", value: checked === true })
            }
          />
          <Label className="text-sm" htmlFor="kf-aktif" style={{ margin: 0, cursor: "pointer" }}>
            Kategori aktif
          </Label>
        </div>

        {form.errorMsg && (
          <div
            style={{
              fontSize: 13,
              color: "hsl(var(--feedback-danger))",
              marginTop: 4,
            }}
          >
            {form.errorMsg}
          </div>
        )}
      </Drawer>

      <ConfirmDialog
        open={modalMode === "delete"}
        onOpenChange={(open) => {
          if (!open) closeModal();
        }}
        variant="destructive"
        showReason={false}
        title="Hapus Kategori"
        confirmLabel="Hapus"
        busy={deleteMutation.isPending}
        error={
          deleteError ? (
            <>
              {deleteError}
              <div className="mt-1.5 text-xs font-normal text-content-secondary">
                Kategori sedang dipakai. Nonaktifkan saja daripada menghapus.
              </div>
            </>
          ) : null
        }
        onConfirm={handleDelete}
        description={
          deleteTarget
            ? `Yakin ingin menghapus kategori "${deleteTarget.label}" secara permanen? Tindakan ini tidak dapat dibatalkan. Jika kategori sedang dipakai oleh tiket, penghapusan akan gagal.`
            : undefined
        }
      />
    </div>
  );
}

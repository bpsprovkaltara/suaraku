"use client";

import { useEffect, useMemo, useReducer, useState } from "react";
import { Button, Input, Label } from "@bpsprovkaltara/design-system";

import { motion } from "motion/react";
import { fadeInUp, staggerContainer, transitionMedium } from "@/presentation/lib/motion";
import { Modal } from "@/presentation/components/modal";
import { Drawer } from "@/presentation/components/drawer";
import { Icon } from "@/presentation/components/icon";
import { ListSkeleton } from "@/presentation/components/skeleton";
import { TablePagination } from "@/presentation/components/table-pagination";
import { ApiClientError } from "@/presentation/lib/api-client";
import {
  useBidangList,
  useCreateBidang,
  useUpdateBidang,
  useDeleteBidang,
  type BidangDTO,
} from "@/presentation/hooks/use-bidang";

// ─── Slug derivation ────────────────────────────────────────────────────────

function deriveSlug(label: string): string {
  return label
    .toLowerCase()
    .replace(/[\s_]+/g, "-")
    .replace(/[^a-z0-9-]/g, "")
    .replace(/-+/g, "-")
    .slice(0, 40);
}

// ─── Color presets (HSL "H S% L%") ──────────────────────────────────────────

const COLOR_PRESETS = [
  "214 89% 45%", // biru
  "262 72% 52%", // ungu
  "160 84% 39%", // hijau
  "38 92% 46%", // oranye
  "0 72% 51%", // merah
  "199 89% 48%", // cyan
];

// ─── Form state ─────────────────────────────────────────────────────────────

type FormState = {
  label: string;
  slug: string;
  slugTouched: boolean;
  namaLengkap: string;
  color: string;
  errorMsg: string | null;
};

type FormAction =
  | { type: "reset_create" }
  | { type: "reset_edit"; payload: BidangDTO }
  | { type: "set_label"; value: string }
  | { type: "set_slug"; value: string }
  | { type: "set_namaLengkap"; value: string }
  | { type: "set_color"; value: string }
  | { type: "set_error"; msg: string | null };

function emptyForm(): FormState {
  return {
    label: "",
    slug: "",
    slugTouched: false,
    namaLengkap: "",
    color: COLOR_PRESETS[0],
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
        namaLengkap: action.payload.namaLengkap,
        color: action.payload.color,
        errorMsg: null,
      };
    case "set_label": {
      const newSlug = !state.slugTouched
        ? deriveSlug(action.value)
        : state.slug;
      return { ...state, label: action.value, slug: newSlug, errorMsg: null };
    }
    case "set_slug":
      return { ...state, slug: action.value, slugTouched: true, errorMsg: null };
    case "set_namaLengkap":
      return { ...state, namaLengkap: action.value, errorMsg: null };
    case "set_color":
      return { ...state, color: action.value, errorMsg: null };
    case "set_error":
      return { ...state, errorMsg: action.msg };
    default:
      return state;
  }
}

const SLUG_RE = /^[a-z0-9-]+$/;
const HSL_RE = /^\d{1,3}\s+\d{1,3}%\s+\d{1,3}%$/;
const PAGE_SIZE = 12;

function isFormValid(s: FormState): boolean {
  const label = s.label.trim();
  if (!label || label.length > 80) return false;
  if (s.slug.length < 2 || s.slug.length > 40 || !SLUG_RE.test(s.slug))
    return false;
  const nama = s.namaLengkap.trim();
  if (!nama || nama.length > 160) return false;
  if (!HSL_RE.test(s.color.trim())) return false;
  return true;
}

// ─── Main component ──────────────────────────────────────────────────────────

type ModalMode = "create" | "edit" | "delete" | null;

export function BidangManagement() {
  // Data
  const { data: allBidang, isLoading, isError, error } = useBidangList();

  // Mutations
  const createMutation = useCreateBidang();
  const [selectedForEdit, setSelectedForEdit] = useState<BidangDTO | null>(null);
  const updateMutation = useUpdateBidang(selectedForEdit?.id ?? "");
  const deleteMutation = useDeleteBidang();

  // Modal
  const [modalMode, setModalMode] = useState<ModalMode>(null);
  const [deleteTarget, setDeleteTarget] = useState<BidangDTO | null>(null);
  const [deleteError, setDeleteError] = useState<string | null>(null);

  // Form
  const [form, dispatch] = useReducer(formReducer, emptyForm());

  // Filter state
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);

  // Reset form when create/edit drawer opens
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

  // Client-side filtering
  const shown = useMemo(() => {
    if (!allBidang) return [];
    const needle = search.trim().toLowerCase();
    if (!needle) return allBidang;
    return allBidang.filter(
      (b) =>
        b.label.toLowerCase().includes(needle) ||
        b.slug.toLowerCase().includes(needle) ||
        b.namaLengkap.toLowerCase().includes(needle),
    );
  }, [allBidang, search]);

  const total = shown.length;
  const totalPages = Math.max(1, Math.ceil(total / PAGE_SIZE));
  const safePage = Math.min(page, totalPages);
  const paged = shown.slice((safePage - 1) * PAGE_SIZE, safePage * PAGE_SIZE);

  // ── Handlers ──────────────────────────────────────────────────────────────

  function openCreate() {
    setSelectedForEdit(null);
    setModalMode("create");
  }

  function openEdit(row: BidangDTO) {
    setSelectedForEdit(row);
    setModalMode("edit");
  }

  function openDelete(row: BidangDTO) {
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
      namaLengkap: form.namaLengkap.trim(),
      color: form.color.trim(),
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
    if (!deleteTarget) return;
    setDeleteError(null);
    try {
      await deleteMutation.mutateAsync(deleteTarget.id);
      closeModal();
    } catch (e) {
      const msg =
        e instanceof ApiClientError
          ? e.message
          : e instanceof Error
            ? e.message
            : "Terjadi kesalahan. Coba lagi.";
      setDeleteError(msg);
    }
  }

  // ── Render ────────────────────────────────────────────────────────────────

  const isPendingSave =
    modalMode === "create" ? createMutation.isPending : updateMutation.isPending;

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

  const deleteFooter = (
    <>
      <Button
        variant="ghost"
        onClick={closeModal}
        disabled={deleteMutation.isPending}
      >
        Batal
      </Button>
      <Button
        onClick={handleDelete}
        loading={deleteMutation.isPending}
        disabled={deleteMutation.isPending}
        style={{
          background: "hsl(var(--feedback-danger))",
          color: "#fff",
          border: "none",
        }}
      >
        Hapus
      </Button>
    </>
  );

  const colorValid = HSL_RE.test(form.color.trim());

  return (
    <div>
      {/* Page header */}
      <div
        className="t-pagehead"
        style={{
          display: "flex",
          alignItems: "flex-start",
          justifyContent: "space-between",
          gap: 12,
        }}
      >
        <div>
          <h1>Manajemen Bidang</h1>
          <p>
            Kelola bidang (unit kerja) yang menaungi kategori tiket dan admin.
            {allBidang && (
              <>
                {" "}
                &mdash; <strong>{allBidang.length}</strong> bidang terdaftar.
              </>
            )}
          </p>
        </div>
        <Button onClick={openCreate} style={{ flexShrink: 0 }}>
          <Icon name="plus" size={15} /> Tambah Bidang
        </Button>
      </div>

      {/* Filter bar */}
      <div className="t-filterbar">
        <div className="t-search t-search--grow">
          <Icon name="search" size={14} className="t-search__ico" />
          <Input
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              setPage(1);
            }}
            placeholder="Cari label, nama lengkap, atau slug…"
            style={{ paddingLeft: 32, height: 36 }}
          />
        </div>
      </div>

      {/* Table */}
      <div className="t-isstable">
        {isLoading ? (
          <ListSkeleton rows={6} />
        ) : isError ? (
          <div className="t-empty">
            {error instanceof Error ? error.message : "Gagal memuat data."}
          </div>
        ) : !allBidang || allBidang.length === 0 ? (
          <div className="t-empty">Belum ada bidang.</div>
        ) : shown.length === 0 ? (
          <div className="t-empty">Tidak ada bidang yang cocok.</div>
        ) : (
          <table className="t-mtable" style={{ border: "none", borderRadius: 0 }}>
            <thead>
              <tr>
                <th style={{ width: 64 }}>Warna</th>
                <th>Label</th>
                <th>Nama Lengkap</th>
                <th>Slug</th>
                <th>Aksi</th>
              </tr>
            </thead>
            <motion.tbody variants={staggerContainer} initial="initial" animate="animate">
              {paged.map((row) => (
                <motion.tr key={row.id} variants={fadeInUp} transition={transitionMedium}>
                  {/* WARNA */}
                  <td>
                    <span
                      aria-hidden
                      style={{
                        display: "inline-block",
                        width: 18,
                        height: 18,
                        borderRadius: 9999,
                        background: `hsl(${row.color})`,
                        border: "1px solid hsl(var(--border-subtle))",
                      }}
                    />
                  </td>

                  {/* LABEL */}
                  <td style={{ fontWeight: 600 }}>{row.label}</td>

                  {/* NAMA LENGKAP */}
                  <td>{row.namaLengkap}</td>

                  {/* SLUG */}
                  <td
                    style={{
                      fontFamily: "var(--font-mono)",
                      fontSize: 12,
                      color: "hsl(var(--content-tertiary))",
                    }}
                  >
                    {row.slug}
                  </td>

                  {/* AKSI */}
                  <td>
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
                  </td>
                </motion.tr>
              ))}
            </motion.tbody>
          </table>
        )}
      </div>

      {!isLoading && !isError && total > 0 && (
        <TablePagination
          page={safePage}
          totalPages={totalPages}
          total={total}
          unit="bidang"
          onPageChange={setPage}
        />
      )}

      {/* Create / Edit drawer */}
      <Drawer
        open={modalMode === "create" || modalMode === "edit"}
        onClose={closeModal}
        icon="building"
        title={modalMode === "create" ? "Tambah Bidang" : "Ubah Bidang"}
        desc={
          modalMode === "create"
            ? "Isi data bidang baru."
            : "Perbarui data bidang."
        }
        footer={formFooter}
      >
        {/* Label */}
        <div className="t-field">
          <Label className="label" htmlFor="bf-label">
            Label <span style={{ color: "hsl(var(--feedback-danger))" }}>*</span>
          </Label>
          <Input
            id="bf-label"
            value={form.label}
            onChange={(e) => dispatch({ type: "set_label", value: e.target.value })}
            placeholder="mis. IPDS"
            maxLength={80}
            autoComplete="off"
          />
        </div>

        {/* Slug */}
        <div className="t-field">
          <Label className="label" htmlFor="bf-slug">
            Slug <span style={{ color: "hsl(var(--feedback-danger))" }}>*</span>
          </Label>
          <Input
            id="bf-slug"
            value={form.slug}
            onChange={(e) => dispatch({ type: "set_slug", value: e.target.value })}
            placeholder="mis. ipds"
            maxLength={40}
            autoComplete="off"
          />
          <div className="t-hintsm">
            Hanya huruf kecil, angka, dan tanda hubung. 2–40 karakter.
          </div>
        </div>

        {/* Nama Lengkap */}
        <div className="t-field">
          <Label className="label" htmlFor="bf-nama">
            Nama Lengkap{" "}
            <span style={{ color: "hsl(var(--feedback-danger))" }}>*</span>
          </Label>
          <Input
            id="bf-nama"
            value={form.namaLengkap}
            onChange={(e) =>
              dispatch({ type: "set_namaLengkap", value: e.target.value })
            }
            placeholder="mis. Integrasi Pengolahan & Diseminasi Statistik"
            maxLength={160}
            autoComplete="off"
          />
        </div>

        {/* Warna */}
        <div className="t-field">
          <Label className="label" htmlFor="bf-color">
            Warna <span style={{ color: "hsl(var(--feedback-danger))" }}>*</span>
          </Label>
          <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
            <span
              aria-hidden
              style={{
                flexShrink: 0,
                width: 34,
                height: 34,
                borderRadius: 8,
                background: colorValid ? `hsl(${form.color.trim()})` : "transparent",
                border: "1px solid hsl(var(--border-subtle))",
              }}
            />
            <Input
              id="bf-color"
              value={form.color}
              onChange={(e) => dispatch({ type: "set_color", value: e.target.value })}
              placeholder="214 89% 45%"
              maxLength={20}
              autoComplete="off"
              style={{ fontFamily: "var(--font-mono)" }}
            />
          </div>
          <div
            style={{ display: "flex", gap: 6, marginTop: 8, flexWrap: "wrap" }}
          >
            {COLOR_PRESETS.map((c) => (
              <button
                key={c}
                type="button"
                aria-label={`Pilih warna ${c}`}
                onClick={() => dispatch({ type: "set_color", value: c })}
                style={{
                  width: 24,
                  height: 24,
                  borderRadius: 6,
                  background: `hsl(${c})`,
                  cursor: "pointer",
                  border:
                    form.color.trim() === c
                      ? "2px solid hsl(var(--content-primary))"
                      : "1px solid hsl(var(--border-subtle))",
                }}
              />
            ))}
          </div>
          <div className="t-hintsm">Format HSL &quot;H S% L%&quot;.</div>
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

      {/* Delete confirm modal */}
      <Modal
        className="t-modal--confirm"
        open={modalMode === "delete"}
        onClose={closeModal}
        icon="trash"
        title="Hapus Bidang"
        desc={
          deleteTarget
            ? `Yakin ingin menghapus bidang "${deleteTarget.label}" secara permanen?`
            : undefined
        }
        footer={deleteFooter}
      >
        <p
          style={{
            fontSize: 13.5,
            color: "hsl(var(--content-secondary))",
            lineHeight: 1.55,
            margin: 0,
          }}
        >
          Tindakan ini tidak dapat dibatalkan. Jika bidang masih dipakai oleh
          kategori atau admin, penghapusan akan gagal.
        </p>

        {deleteError && (
          <>
            <div
              style={{
                marginTop: 14,
                fontSize: 13,
                color: "hsl(var(--feedback-danger))",
                fontWeight: 600,
              }}
            >
              {deleteError}
            </div>
            <div
              style={{
                marginTop: 6,
                fontSize: 12.5,
                color: "hsl(var(--content-secondary))",
              }}
            >
              Pindahkan kategori &amp; admin ke bidang lain lebih dulu.
            </div>
          </>
        )}
      </Modal>
    </div>
  );
}

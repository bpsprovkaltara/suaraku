"use client";

import { useEffect, useMemo, useReducer, useState } from "react";
import {
  Button,
  Input,
  Label,
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@bpsprovkaltara/design-system";

import { motion } from "motion/react";
import { fadeInUp, staggerContainer, transitionMedium } from "@/presentation/lib/motion";
import { Modal } from "@/presentation/components/modal";
import { Drawer } from "@/presentation/components/drawer";
import { Icon } from "@/presentation/components/icon";
import { ListSkeleton } from "@/presentation/components/skeleton";
import { TablePagination } from "@/presentation/components/table-pagination";
import { ApiClientError } from "@/presentation/lib/api-client";
import {
  useFeedbackKategoriList,
  useCreateFeedbackKategori,
  useUpdateFeedbackKategori,
  useDeleteFeedbackKategori,
  useToggleFeedbackKategori,
  type FeedbackKategoriDTO,
} from "@/presentation/hooks/use-feedback-kategori";

function deriveSlug(label: string): string {
  return label
    .toLowerCase()
    .replace(/[\s_]+/g, "-")
    .replace(/[^a-z0-9-]/g, "")
    .replace(/-+/g, "-")
    .slice(0, 40);
}

type FormState = {
  label: string;
  slug: string;
  slugTouched: boolean;
  deskripsi: string;
  icon: string;
  aktif: boolean;
  errorMsg: string | null;
};

type FormAction =
  | { type: "reset_create" }
  | { type: "reset_edit"; payload: FeedbackKategoriDTO }
  | { type: "set_label"; value: string }
  | { type: "set_slug"; value: string }
  | { type: "set_deskripsi"; value: string }
  | { type: "set_icon"; value: string }
  | { type: "set_aktif"; value: boolean }
  | { type: "set_error"; msg: string | null };

function emptyForm(): FormState {
  return {
    label: "",
    slug: "",
    slugTouched: false,
    deskripsi: "",
    icon: "",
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
        deskripsi: action.payload.deskripsi ?? "",
        icon: action.payload.icon ?? "",
        aktif: action.payload.aktif,
        errorMsg: null,
      };
    case "set_label": {
      const newSlug = !state.slugTouched ? deriveSlug(action.value) : state.slug;
      return { ...state, label: action.value, slug: newSlug, errorMsg: null };
    }
    case "set_slug":
      return { ...state, slug: action.value, slugTouched: true, errorMsg: null };
    case "set_deskripsi":
      return { ...state, deskripsi: action.value, errorMsg: null };
    case "set_icon":
      return { ...state, icon: action.value, errorMsg: null };
    case "set_aktif":
      return { ...state, aktif: action.value };
    case "set_error":
      return { ...state, errorMsg: action.msg };
    default:
      return state;
  }
}

const SLUG_RE = /^[a-z0-9-]+$/;
const PAGE_SIZE = 12;

function isFormValid(s: FormState): boolean {
  if (!s.label.trim() || s.label.trim().length > 80) return false;
  if (s.slug.length < 2 || s.slug.length > 40 || !SLUG_RE.test(s.slug)) return false;
  if (s.deskripsi.length > 400) return false;
  if (s.icon.length > 40) return false;
  return true;
}

type ModalMode = "create" | "edit" | "delete" | null;

export function FeedbackKategoriManagement() {
  const { data: allKategori, isLoading, isError, error } = useFeedbackKategoriList();

  const createMutation = useCreateFeedbackKategori();
  const [selectedForEdit, setSelectedForEdit] = useState<FeedbackKategoriDTO | null>(null);
  const updateMutation = useUpdateFeedbackKategori(selectedForEdit?.id ?? "");
  const deleteMutation = useDeleteFeedbackKategori();
  const toggleMutation = useToggleFeedbackKategori();

  const [modalMode, setModalMode] = useState<ModalMode>(null);
  const [deleteTarget, setDeleteTarget] = useState<FeedbackKategoriDTO | null>(null);
  const [deleteError, setDeleteError] = useState<string | null>(null);

  const [form, dispatch] = useReducer(formReducer, emptyForm());

  const [search, setSearch] = useState("");
  const [filterStatus, setFilterStatus] = useState<"semua" | "aktif" | "nonaktif">("semua");
  const [page, setPage] = useState(1);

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

  const shown = useMemo(() => {
    if (!allKategori) return [];
    let rows = allKategori;
    const needle = search.trim().toLowerCase();
    if (needle) {
      rows = rows.filter(
        (k) =>
          k.label.toLowerCase().includes(needle) ||
          k.slug.toLowerCase().includes(needle),
      );
    }
    if (filterStatus === "aktif") {
      rows = rows.filter((k) => k.aktif);
    } else if (filterStatus === "nonaktif") {
      rows = rows.filter((k) => !k.aktif);
    }
    return rows;
  }, [allKategori, search, filterStatus]);

  const total = shown.length;
  const totalPages = Math.max(1, Math.ceil(total / PAGE_SIZE));
  const safePage = Math.min(page, totalPages);
  const paged = shown.slice((safePage - 1) * PAGE_SIZE, safePage * PAGE_SIZE);

  function openCreate() {
    setSelectedForEdit(null);
    setModalMode("create");
  }

  function openEdit(row: FeedbackKategoriDTO) {
    setSelectedForEdit(row);
    setModalMode("edit");
  }

  function openDelete(row: FeedbackKategoriDTO) {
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
      deskripsi: form.deskripsi.trim() || null,
      icon: form.icon.trim() || null,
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
      <Button variant="ghost" onClick={closeModal} disabled={deleteMutation.isPending}>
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

  return (
    <div>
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
          <h1>Manajemen Kategori Kritik &amp; Saran</h1>
          <p>
            Kelola kategori pilihan untuk masukan anonim.
            {allKategori && (
              <>
                {" "}
                &mdash; <strong>{allKategori.length}</strong> kategori terdaftar.
              </>
            )}
          </p>
        </div>
        <Button onClick={openCreate} style={{ flexShrink: 0 }}>
          <Icon name="plus" size={15} /> Tambah Kategori
        </Button>
      </div>

      <div className="t-filterbar">
        <div className="t-search t-search--grow">
          <Icon name="search" size={14} className="t-search__ico" />
          <Input
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              setPage(1);
            }}
            placeholder="Cari label atau slug…"
            style={{ paddingLeft: 32, height: 36 }}
          />
        </div>
        <div style={{ width: 150, flexShrink: 0 }}>
          <Select
            value={filterStatus}
            onValueChange={(v) => {
              setFilterStatus(v as "semua" | "aktif" | "nonaktif");
              setPage(1);
            }}
          >
            <SelectTrigger size="sm">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="semua">Semua Status</SelectItem>
              <SelectItem value="aktif">Aktif</SelectItem>
              <SelectItem value="nonaktif">Nonaktif</SelectItem>
            </SelectContent>
          </Select>
        </div>
      </div>

      <div className="t-isstable">
        {isLoading ? (
          <ListSkeleton rows={6} />
        ) : isError ? (
          <div className="t-empty">
            {error instanceof Error ? error.message : "Gagal memuat data."}
          </div>
        ) : !allKategori || allKategori.length === 0 ? (
          <div className="t-empty">Belum ada kategori.</div>
        ) : shown.length === 0 ? (
          <div className="t-empty">Tidak ada kategori yang cocok.</div>
        ) : (
          <table className="t-mtable" style={{ border: "none", borderRadius: 0 }}>
            <thead>
              <tr>
                <th>Label</th>
                <th>Slug</th>
                <th>Status</th>
                <th>Aksi</th>
              </tr>
            </thead>
            <motion.tbody variants={staggerContainer} initial="initial" animate="animate">
              {paged.map((row) => {
                const isTogglePending =
                  toggleMutation.isPending && toggleMutation.variables?.id === row.id;

                return (
                  <motion.tr key={row.id} variants={fadeInUp} transition={transitionMedium}>
                    <td style={{ fontWeight: 600 }}>{row.label}</td>
                    <td
                      style={{
                        fontFamily: "var(--font-mono)",
                        fontSize: 12,
                        color: "hsl(var(--content-tertiary))",
                      }}
                    >
                      {row.slug}
                    </td>
                    <td>
                      <button
                        type="button"
                        className="t-rolebadge"
                        onClick={() =>
                          !isTogglePending &&
                          toggleMutation.mutate({ id: row.id, aktif: !row.aktif })
                        }
                        disabled={isTogglePending}
                        aria-label={row.aktif ? "Nonaktifkan kategori" : "Aktifkan kategori"}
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
                    </td>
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
                );
              })}
            </motion.tbody>
          </table>
        )}
      </div>

      {!isLoading && !isError && total > 0 && (
        <TablePagination
          page={safePage}
          totalPages={totalPages}
          total={total}
          unit="kategori"
          onPageChange={setPage}
        />
      )}

      <Drawer
        open={modalMode === "create" || modalMode === "edit"}
        onClose={closeModal}
        icon="tag"
        title={modalMode === "create" ? "Tambah Kategori" : "Ubah Kategori"}
        desc={
          modalMode === "create"
            ? "Isi data kategori baru untuk Kritik & Saran."
            : "Perbarui data kategori."
        }
        footer={formFooter}
      >
        <div className="t-field">
          <Label className="label" htmlFor="fk-label">
            Label <span style={{ color: "hsl(var(--feedback-danger))" }}>*</span>
          </Label>
          <Input
            id="fk-label"
            value={form.label}
            onChange={(e) => dispatch({ type: "set_label", value: e.target.value })}
            placeholder="mis. Fasilitas"
            maxLength={80}
            autoComplete="off"
          />
        </div>

        <div className="t-field">
          <Label className="label" htmlFor="fk-slug">
            Slug <span style={{ color: "hsl(var(--feedback-danger))" }}>*</span>
          </Label>
          <Input
            id="fk-slug"
            value={form.slug}
            onChange={(e) => dispatch({ type: "set_slug", value: e.target.value })}
            placeholder="mis. fasilitas"
            maxLength={40}
            autoComplete="off"
          />
          <div className="t-hintsm">
            Hanya huruf kecil, angka, dan tanda hubung. 2–40 karakter.
          </div>
        </div>

        <div className="t-field">
          <Label className="label" htmlFor="fk-deskripsi">
            Deskripsi (opsional)
          </Label>
          <textarea
            id="fk-deskripsi"
            className="t-textarea"
            value={form.deskripsi}
            onChange={(e) => dispatch({ type: "set_deskripsi", value: e.target.value })}
            placeholder="Keterangan singkat tentang kategori ini…"
            maxLength={400}
          />
        </div>

        <div className="t-field">
          <Label className="label" htmlFor="fk-icon">
            Ikon (opsional)
          </Label>
          <Input
            id="fk-icon"
            value={form.icon}
            onChange={(e) => dispatch({ type: "set_icon", value: e.target.value })}
            placeholder="mis. building"
            maxLength={40}
            autoComplete="off"
          />
        </div>

        <div
          style={{
            display: "flex",
            alignItems: "center",
            gap: 10,
            marginBottom: 18,
          }}
        >
          <input
            id="fk-aktif"
            type="checkbox"
            checked={form.aktif}
            onChange={(e) => dispatch({ type: "set_aktif", value: e.target.checked })}
            style={{
              width: 16,
              height: 16,
              accentColor: "hsl(var(--brand-primary))",
              cursor: "pointer",
            }}
          />
          <Label className="label" htmlFor="fk-aktif" style={{ margin: 0, cursor: "pointer" }}>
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

      <Modal
        className="t-modal--confirm"
        open={modalMode === "delete"}
        onClose={closeModal}
        icon="trash"
        title="Hapus Kategori"
        desc={
          deleteTarget
            ? `Yakin ingin menghapus kategori "${deleteTarget.label}" secara permanen?`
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
          Tindakan ini tidak dapat dibatalkan. Masukan lama dengan label kategori ini tetap
          tersimpan.
        </p>

        {deleteError && (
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
        )}
      </Modal>
    </div>
  );
}

"use client";

import { useMemo, useReducer, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { useSession } from "next-auth/react";
import { Button } from "@/presentation/components/ui/button";
import { Checkbox } from "@/presentation/components/ui/checkbox";
import { ConfirmDialog } from "@/presentation/components/ui/confirm-action-dialog";
import { Input } from "@/presentation/components/ui/input";
import { Label } from "@/presentation/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/presentation/components/ui/select";
import { Textarea } from "@/presentation/components/ui/textarea";
import { useToast } from "@/presentation/hooks/use-toast";

import { Drawer } from "@/presentation/components/drawer";
import { Icon } from "@/presentation/components/icon";
import { ListSkeleton } from "@/presentation/components/skeleton";
import { TablePagination } from "@/presentation/components/ui/table-pagination";
import { ApiClientError } from "@/presentation/lib/api-client";
import { DEFAULT_PAGE_SIZE } from "@/presentation/lib/constants";
import { DISCLOSE_IN, FADE_IN } from "@/presentation/lib/motion-classes";
import {
  useKbList,
  useKbArticle,
  useCreateKbArticle,
  useUpdateKbArticle,
  useDeleteKbArticle,
  useToggleKbPopuler,
  type KbArticleDTO,
} from "@/presentation/hooks/use-kb";
import { useKategoriList } from "@/presentation/hooks/use-kategori";
import type { Role } from "@/core/entities/enums";

const PAGE_SIZE = DEFAULT_PAGE_SIZE;

type FormState = {
  pertanyaan: string;
  jawaban: string;
  tag: string;
  populer: boolean;
  kategoriId: string;
  errorMsg: string | null;
};

type FormAction =
  | { type: "reset_create" }
  | { type: "reset_edit"; payload: KbArticleDTO }
  | { type: "set"; field: keyof Omit<FormState, "errorMsg">; value: string | boolean }
  | { type: "set_error"; msg: string | null };

function emptyForm(): FormState {
  return {
    pertanyaan: "",
    jawaban: "",
    tag: "",
    populer: false,
    kategoriId: "",
    errorMsg: null,
  };
}

function formReducer(state: FormState, action: FormAction): FormState {
  switch (action.type) {
    case "reset_create":
      return emptyForm();
    case "reset_edit":
      return {
        pertanyaan: action.payload.pertanyaan,
        jawaban: action.payload.jawaban,
        tag: action.payload.tag ?? "",
        populer: action.payload.populer,
        kategoriId: action.payload.kategoriId,
        errorMsg: null,
      };
    case "set":
      return { ...state, [action.field]: action.value, errorMsg: null };
    case "set_error":
      return { ...state, errorMsg: action.msg };
    default:
      return state;
  }
}

function canManage(role: Role | undefined): boolean {
  return role === "ADMIN" || role === "SUPERADMIN";
}

export function Bahan() {
  const { data: session } = useSession();
  const role = session?.user?.role as Role | undefined;
  const manage = canManage(role);
  const { toast } = useToast();
  const router = useRouter();
  const searchParams = useSearchParams();
  const highlightId = searchParams.get("highlight");

  const [search, setSearch] = useState(searchParams.get("q") ?? "");
  const [kategoriFilter, setKategoriFilter] = useState<string>("");
  const [populerOnly, setPopulerOnly] = useState(false);
  const [page, setPage] = useState(1);
  const [expandedId, setExpandedId] = useState<string | null>(null);

  const { data: highlightArticle, isLoading: highlightLoading, isError: highlightError } =
    useKbArticle(highlightId ?? undefined);

  function closeHighlight() {
    router.replace("/kb?tab=bahan");
  }

  const [modalMode, setModalMode] = useState<"create" | "edit" | "delete" | null>(null);
  const [selected, setSelected] = useState<KbArticleDTO | null>(null);
  const [form, dispatch] = useReducer(formReducer, emptyForm());

  const listFilter = useMemo(
    () => ({
      search: search.trim() || undefined,
      kategoriId: kategoriFilter || undefined,
      populer: populerOnly ? true : undefined,
    }),
    [search, kategoriFilter, populerOnly],
  );

  const { data: articles = [], isLoading, isError } = useKbList(listFilter);
  const { data: kategori = [] } = useKategoriList({ aktif: true });
  const kategoriById = useMemo(
    () => Object.fromEntries(kategori.map((k) => [k.id, k.label])),
    [kategori],
  );

  const createMut = useCreateKbArticle();
  const updateMut = useUpdateKbArticle(selected?.id ?? "");
  const deleteMut = useDeleteKbArticle();
  const togglePopuler = useToggleKbPopuler();

  const totalPages = Math.max(1, Math.ceil(articles.length / PAGE_SIZE));
  const safePage = Math.min(page, totalPages);
  const pageItems = articles.slice((safePage - 1) * PAGE_SIZE, safePage * PAGE_SIZE);

  function openCreate() {
    setSelected(null);
    dispatch({ type: "reset_create" });
    setModalMode("create");
  }

  function openEdit(a: KbArticleDTO) {
    setSelected(a);
    dispatch({ type: "reset_edit", payload: a });
    setModalMode("edit");
  }

  function openDelete(a: KbArticleDTO) {
    setSelected(a);
    setModalMode("delete");
  }

  async function handleSave() {
    if (form.pertanyaan.trim().length < 5) {
      dispatch({ type: "set_error", msg: "Pertanyaan minimal 5 karakter." });
      return;
    }
    if (form.jawaban.trim().length < 5) {
      dispatch({ type: "set_error", msg: "Jawaban minimal 5 karakter." });
      return;
    }
    if (!form.kategoriId) {
      dispatch({ type: "set_error", msg: "Pilih kategori." });
      return;
    }
    const payload = {
      pertanyaan: form.pertanyaan.trim(),
      jawaban: form.jawaban.trim(),
      tag: form.tag.trim() || null,
      populer: form.populer,
      kategoriId: form.kategoriId,
    };
    try {
      if (modalMode === "create") {
        await createMut.mutateAsync(payload);
        toast({ title: "Artikel ditambahkan" });
      } else if (modalMode === "edit" && selected) {
        await updateMut.mutateAsync(payload);
        toast({ title: "Artikel diperbarui" });
      }
      setModalMode(null);
    } catch (e) {
      dispatch({
        type: "set_error",
        msg: e instanceof ApiClientError ? e.message : "Gagal menyimpan.",
      });
    }
  }

  async function handleDelete() {
    if (!selected) return false;
    try {
      await deleteMut.mutateAsync(selected.id);
      toast({ title: "Artikel dihapus" });
      setModalMode(null);
      return true;
    } catch (e) {
      toast({
        title: e instanceof ApiClientError ? e.message : "Gagal menghapus.",
      });
      return false;
    }
  }

  const saving = createMut.isPending || updateMut.isPending;

  return (
    <div>
      {highlightId && (
        <div className="t-card" style={{ padding: "12px 14px", marginBottom: 14 }}>
          {highlightLoading ? (
            <div className="t-hintsm">Memuat artikel…</div>
          ) : highlightError || !highlightArticle ? (
            <div className="t-kbnote">
              <Icon name="alert" size={15} />
              <span>Artikel tidak ditemukan. Mungkin sudah dihapus.</span>
            </div>
          ) : (
            <div>
              <div className="t-row" style={{ alignItems: "flex-start", gap: 10 }}>
                <Icon name="chevronDown" size={16} style={{ marginTop: 2 }} />
                <div style={{ flex: 1 }}>
                  <div style={{ fontWeight: 600 }}>{highlightArticle.pertanyaan}</div>
                  <div className="t-hintsm" style={{ marginTop: 4 }}>
                    {kategoriById[highlightArticle.kategoriId] ?? "Kategori"}
                    {highlightArticle.tag ? ` · ${highlightArticle.tag}` : ""}
                    {highlightArticle.populer ? " · Populer" : ""}
                  </div>
                </div>
                <button
                  type="button"
                  aria-label="Tutup artikel"
                  onClick={closeHighlight}
                  className="t-search__clear"
                >
                  <Icon name="x" size={14} />
                </button>
              </div>
              <div style={{ marginTop: 10, paddingLeft: 26, whiteSpace: "pre-wrap" }}>
                {highlightArticle.jawaban}
              </div>
            </div>
          )}
        </div>
      )}

      <div className="mb-[14px] flex items-start gap-3">
        <div className="t-filterbar" style={{ flex: 1, marginBottom: 0 }}>
          <div className="t-search" style={{ flex: 1, minWidth: 200 }}>
            <Icon name="search" size={14} className="t-search__ico" />
            <Input
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                setPage(1);
              }}
              placeholder="Cari pertanyaan atau jawaban…"
              style={{ paddingLeft: 32, paddingRight: search.trim() ? 32 : undefined, height: 36 }}
            />
            {search.trim() && (
              <button
                type="button"
                aria-label="Hapus pencarian"
                onClick={() => setSearch("")}
                className="t-search__clear"
              >
                <Icon name="x" size={14} />
              </button>
            )}
          </div>
          <div style={{ width: 180, flexShrink: 0 }}>
            <Select
              value={kategoriFilter || "__all"}
              onValueChange={(value) => {
                setKategoriFilter(value === "__all" ? "" : value);
                setPage(1);
              }}
            >
              <SelectTrigger size="sm" aria-label="Filter kategori">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="__all">Semua kategori</SelectItem>
                {kategori.map((k) => (
                  <SelectItem key={k.id} value={k.id}>
                    {k.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <label className="flex items-center gap-2 text-sm" style={{ flexShrink: 0 }}>
            <Checkbox
              checked={populerOnly}
              onCheckedChange={(checked) => {
                setPopulerOnly(checked === true);
                setPage(1);
              }}
            />
            <span className="t-hintsm">Hanya populer</span>
          </label>
        </div>
        {manage && (
          <Button onClick={openCreate}>
            <Icon name="plus" size={15} /> Tambah artikel
          </Button>
        )}
      </div>

      {isLoading && <ListSkeleton rows={4} />}
      {isError && (
        <div className="t-kbnote">
          <Icon name="alert" size={15} />
          <span>Gagal memuat bahan. Coba muat ulang.</span>
        </div>
      )}
      {!isLoading && !isError && articles.length === 0 && (
        <div className="t-kbnote">
          <Icon name="book" size={15} />
          <span>Belum ada artikel. {manage ? "Tambahkan yang pertama." : ""}</span>
        </div>
      )}

      {/* Kelas animasi ditambahkan saat data siap, jadi daftar memudar masuk setelah skeleton. */}
      <div className={isLoading ? "t-stack" : `t-stack ${FADE_IN}`} style={{ gap: 8 }}>
        {pageItems.map((a) => {
          const open = expandedId === a.id;
          return (
            <div key={a.id} className="t-card" style={{ padding: "12px 14px" }}>
              <button
                type="button"
                className="t-row"
                style={{
                  width: "100%",
                  textAlign: "left",
                  background: "none",
                  border: 0,
                  cursor: "pointer",
                  gap: 10,
                  alignItems: "flex-start",
                }}
                onClick={() => setExpandedId(open ? null : a.id)}
              >
                <Icon
                  name="chevronRight"
                  size={16}
                  className={`transition-transform duration-200 ease-out${open ? " rotate-90" : ""}`}
                  style={{ marginTop: 2 }}
                />
                <div style={{ flex: 1 }}>
                  <div style={{ fontWeight: 600 }}>{a.pertanyaan}</div>
                  <div className="t-hintsm" style={{ marginTop: 4 }}>
                    {kategoriById[a.kategoriId] ?? "Kategori"}
                    {a.tag ? ` · ${a.tag}` : ""}
                    {a.populer ? " · Populer" : ""}
                  </div>
                </div>
              </button>
              {open && (
                <div className={DISCLOSE_IN} style={{ marginTop: 10, paddingLeft: 26, whiteSpace: "pre-wrap" }}>
                  {a.jawaban}
                  {manage && (
                    <div style={{ display: "flex", gap: 8, marginTop: 12 }}>
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() =>
                          togglePopuler.mutate({ id: a.id, populer: !a.populer })
                        }
                      >
                        {a.populer ? "Hapus populer" : "Tandai populer"}
                      </Button>
                      <Button variant="outline" size="sm" onClick={() => openEdit(a)}>
                        Edit
                      </Button>
                      <Button variant="outline" size="sm" onClick={() => openDelete(a)}>
                        Hapus
                      </Button>
                    </div>
                  )}
                </div>
              )}
            </div>
          );
        })}
      </div>

      {articles.length > PAGE_SIZE && (
        <TablePagination
          page={safePage}
          pageSize={PAGE_SIZE}
          total={articles.length}
          onPageChange={setPage}
        />
      )}

      <Drawer
        open={modalMode === "create" || modalMode === "edit"}
        onClose={() => setModalMode(null)}
        icon="book"
        title={modalMode === "create" ? "Artikel baru" : "Edit artikel"}
        desc="Pertanyaan dan jawaban untuk basis pengetahuan."
        footer={
          <>
            <Button variant="outline" onClick={() => setModalMode(null)}>
              Batal
            </Button>
            <Button onClick={handleSave} loading={saving}>
              Simpan
            </Button>
          </>
        }
      >
        <div className="t-field">
          <Label className="text-sm">Pertanyaan</Label>
          <Input
            value={form.pertanyaan}
            onChange={(e) => dispatch({ type: "set", field: "pertanyaan", value: e.target.value })}
          />
        </div>
        <div className="t-field">
          <Label className="text-sm">Jawaban</Label>
          <Textarea
            className="text-sm"
            rows={8}
            value={form.jawaban}
            onChange={(e) => dispatch({ type: "set", field: "jawaban", value: e.target.value })}
          />
        </div>
        <div className="t-field">
          <Label className="text-sm">Kategori</Label>
          <Select
            value={form.kategoriId || undefined}
            onValueChange={(v) => dispatch({ type: "set", field: "kategoriId", value: v })}
          >
            <SelectTrigger>
              <SelectValue placeholder="Pilih kategori" />
            </SelectTrigger>
            <SelectContent>
              {kategori.map((k) => (
                <SelectItem key={k.id} value={k.id}>
                  {k.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
        <div className="t-field">
          <Label className="text-sm">Tag (opsional)</Label>
          <Input
            value={form.tag}
            onChange={(e) => dispatch({ type: "set", field: "tag", value: e.target.value })}
          />
        </div>
        <label className="flex items-center gap-2 text-sm">
          <Checkbox
            checked={form.populer}
            onCheckedChange={(checked) =>
              dispatch({ type: "set", field: "populer", value: checked === true })
            }
          />
          <span>Tandai sebagai populer</span>
        </label>
        {form.errorMsg && <div className="t-formerr">{form.errorMsg}</div>}
      </Drawer>

      <ConfirmDialog
        open={modalMode === "delete"}
        onOpenChange={(open) => {
          if (!open) setModalMode(null);
        }}
        variant="destructive"
        showReason={false}
        title="Hapus artikel?"
        confirmLabel="Hapus"
        busy={deleteMut.isPending}
        onConfirm={handleDelete}
        description={
          selected
            ? `Hapus “${selected.pertanyaan}”? Tindakan ini tidak dapat dibatalkan.`
            : undefined
        }
      />
    </div>
  );
}

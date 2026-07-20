"use client";

import { useMemo, useReducer, useState } from "react";
import { useSession } from "next-auth/react";
import {
  Button,
  Checkbox,
  Input,
  Label,
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
  Textarea,
  useToast,
} from "@bpsprovkaltara/design-system";

import { Drawer } from "@/presentation/components/drawer";
import { Modal } from "@/presentation/components/modal";
import { Icon } from "@/presentation/components/icon";
import { ListSkeleton } from "@/presentation/components/skeleton";
import { TablePagination } from "@/presentation/components/table-pagination";
import { ApiClientError } from "@/presentation/lib/api-client";
import {
  useKbList,
  useCreateKbArticle,
  useUpdateKbArticle,
  useDeleteKbArticle,
  useToggleKbPopuler,
  type KbArticleDTO,
} from "@/presentation/hooks/use-kb";
import { useKategoriList } from "@/presentation/hooks/use-kategori";
import type { Role } from "@/core/entities/enums";

const PAGE_SIZE = 10;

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

  const [search, setSearch] = useState("");
  const [kategoriFilter, setKategoriFilter] = useState<string>("");
  const [populerOnly, setPopulerOnly] = useState(false);
  const [page, setPage] = useState(1);
  const [expandedId, setExpandedId] = useState<string | null>(null);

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

  const pageCount = Math.max(1, Math.ceil(articles.length / PAGE_SIZE));
  const pageItems = articles.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE);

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
    if (!selected) return;
    try {
      await deleteMut.mutateAsync(selected.id);
      toast({ title: "Artikel dihapus" });
      setModalMode(null);
    } catch (e) {
      toast({
        title: e instanceof ApiClientError ? e.message : "Gagal menghapus.",
      });
    }
  }

  const saving = createMut.isPending || updateMut.isPending;

  return (
    <div>
      <div className="t-toolbar" style={{ marginBottom: 16, gap: 10, flexWrap: "wrap" }}>
        <Input
          placeholder="Cari pertanyaan atau jawaban…"
          value={search}
          onChange={(e) => {
            setSearch(e.target.value);
            setPage(1);
          }}
          style={{ maxWidth: 280 }}
        />
        <Select
          value={kategoriFilter || "__all"}
          onValueChange={(v) => {
            setKategoriFilter(v === "__all" ? "" : v);
            setPage(1);
          }}
        >
          <SelectTrigger style={{ width: 200 }}>
            <SelectValue placeholder="Semua kategori" />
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
        <label className="flex items-center gap-2 text-sm">
          <Checkbox
            checked={populerOnly}
            onCheckedChange={(checked) => {
              setPopulerOnly(checked === true);
              setPage(1);
            }}
          />
          <span className="t-hintsm">Hanya populer</span>
        </label>
        {manage && (
          <Button onClick={openCreate} style={{ marginLeft: "auto" }}>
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

      <div className="t-stack" style={{ gap: 8 }}>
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
                <Icon name={open ? "chevronDown" : "chevronRight"} size={16} style={{ marginTop: 2 }} />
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
                <div style={{ marginTop: 10, paddingLeft: 26, whiteSpace: "pre-wrap" }}>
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
          page={page}
          totalPages={pageCount}
          total={articles.length}
          unit="artikel"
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
          <Label>Pertanyaan</Label>
          <Input
            value={form.pertanyaan}
            onChange={(e) => dispatch({ type: "set", field: "pertanyaan", value: e.target.value })}
          />
        </div>
        <div className="t-field">
          <Label>Jawaban</Label>
          <Textarea
            rows={8}
            value={form.jawaban}
            onChange={(e) => dispatch({ type: "set", field: "jawaban", value: e.target.value })}
          />
        </div>
        <div className="t-field">
          <Label>Kategori</Label>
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
          <Label>Tag (opsional)</Label>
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

      <Modal
        className="t-modal--confirm"
        open={modalMode === "delete"}
        onClose={() => setModalMode(null)}
        icon="trash"
        title="Hapus artikel?"
        desc={selected ? `Hapus “${selected.pertanyaan}”?` : undefined}
        footer={
          <>
            <Button variant="ghost" onClick={() => setModalMode(null)}>
              Batal
            </Button>
            <Button onClick={handleDelete} loading={deleteMut.isPending}>
              Hapus
            </Button>
          </>
        }
      >
        <p className="t-hintsm">Tindakan ini tidak dapat dibatalkan.</p>
      </Modal>
    </div>
  );
}

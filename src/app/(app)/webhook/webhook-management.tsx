"use client";

import { useReducer, useState } from "react";
import { Button } from "@/presentation/components/ui/button";
import { Checkbox } from "@/presentation/components/ui/checkbox";
import { ConfirmDialog } from "@/presentation/components/ui/confirm-action-dialog";
import { Input } from "@/presentation/components/ui/input";
import { Label } from "@/presentation/components/ui/label";
import { PageHeader } from "@/presentation/components/ui/page-header";
import { useToast } from "@/presentation/hooks/use-toast";

import type { NotifEvent } from "@/core/entities/enums";
import { Drawer } from "@/presentation/components/drawer";
import { Icon } from "@/presentation/components/icon";
import { ListSkeleton } from "@/presentation/components/skeleton";
import { ApiClientError } from "@/presentation/lib/api-client";
import {
  useCreateWebhook,
  useDeleteWebhook,
  useTestWebhook,
  useUpdateWebhook,
  useWebhookList,
  type WebhookDTO,
} from "@/presentation/hooks/use-webhooks";
import { FADE_IN } from "@/presentation/lib/motion-classes";

const ALL_EVENTS: { id: NotifEvent; label: string }[] = [
  { id: "TIKET_BARU", label: "Tiket baru" },
  { id: "PERUBAHAN_STATUS", label: "Perubahan status" },
  { id: "TIKET_SELESAI", label: "Tiket selesai" },
  { id: "SLA_TERLAMPAUI", label: "SLA terlampaui" },
  { id: "ANON_MASUK", label: "Ide/masukan masuk" },
];

type FormState = {
  nama: string;
  url: string;
  events: NotifEvent[];
  aktif: boolean;
  errorMsg: string | null;
};

type FormAction =
  | { type: "reset_create" }
  | { type: "reset_edit"; payload: WebhookDTO }
  | { type: "set_nama"; value: string }
  | { type: "set_url"; value: string }
  | { type: "toggle_event"; event: NotifEvent }
  | { type: "set_aktif"; value: boolean }
  | { type: "set_error"; msg: string | null };

function emptyForm(): FormState {
  return { nama: "", url: "", events: ["TIKET_BARU"], aktif: true, errorMsg: null };
}

function formReducer(state: FormState, action: FormAction): FormState {
  switch (action.type) {
    case "reset_create":
      return emptyForm();
    case "reset_edit":
      return {
        nama: action.payload.nama,
        url: action.payload.url,
        events: [...action.payload.events],
        aktif: action.payload.aktif,
        errorMsg: null,
      };
    case "set_nama":
      return { ...state, nama: action.value, errorMsg: null };
    case "set_url":
      return { ...state, url: action.value, errorMsg: null };
    case "toggle_event": {
      const has = state.events.includes(action.event);
      return {
        ...state,
        events: has
          ? state.events.filter((e) => e !== action.event)
          : [...state.events, action.event],
        errorMsg: null,
      };
    }
    case "set_aktif":
      return { ...state, aktif: action.value };
    case "set_error":
      return { ...state, errorMsg: action.msg };
    default:
      return state;
  }
}

export function WebhookManagement() {
  const { toast } = useToast();
  const { data: hooks = [], isLoading, isError } = useWebhookList();
  const [mode, setMode] = useState<"create" | "edit" | "delete" | null>(null);
  const [selected, setSelected] = useState<WebhookDTO | null>(null);
  const [form, dispatch] = useReducer(formReducer, emptyForm());

  const createMut = useCreateWebhook();
  const updateMut = useUpdateWebhook(selected?.id ?? "");
  const deleteMut = useDeleteWebhook();
  const testMut = useTestWebhook();

  async function handleSave() {
    if (!form.nama.trim() || !form.url.trim() || form.events.length === 0) {
      dispatch({ type: "set_error", msg: "Lengkapi nama, URL, dan minimal satu event." });
      return;
    }
    const payload = {
      nama: form.nama.trim(),
      url: form.url.trim(),
      events: form.events,
      aktif: form.aktif,
    };
    try {
      if (mode === "create") {
        await createMut.mutateAsync(payload);
        toast({ title: "Webhook ditambahkan" });
      } else if (mode === "edit" && selected) {
        await updateMut.mutateAsync(payload);
        toast({ title: "Webhook diperbarui" });
      }
      setMode(null);
    } catch (e) {
      dispatch({
        type: "set_error",
        msg: e instanceof ApiClientError ? e.message : "Gagal menyimpan.",
      });
    }
  }

  async function handleTest(id: string) {
    try {
      await testMut.mutateAsync(id);
      toast({ title: "Tes webhook berhasil" });
    } catch (e) {
      toast({
        title: e instanceof ApiClientError ? e.message : "Tes webhook gagal.",
      });
    }
  }

  return (
    <div>
      <div className="mb-[22px]">
        <PageHeader
          title="Webhook Keluar"
          description="Endpoint HTTPS untuk menerima event Suaraku (SSRF-dilindungi)."
          action={
            <Button
              onClick={() => {
                setSelected(null);
                dispatch({ type: "reset_create" });
                setMode("create");
              }}
            >
              <Icon name="plus" size={15} /> Tambah
            </Button>
          }
        />
      </div>

      {isLoading && <ListSkeleton rows={3} />}
      {isError && <div className="t-kbnote">Gagal memuat webhook.</div>}
      {!isLoading && hooks.length === 0 && (
        <div className="t-kbnote">Belum ada webhook. Tambahkan endpoint HTTPS.</div>
      )}

      {/* Kelas animasi ditambahkan saat data siap, jadi daftar memudar masuk setelah skeleton. */}
      <div className={isLoading ? "t-stack" : `t-stack ${FADE_IN}`} style={{ gap: 8 }}>
        {hooks.map((h) => (
          <div key={h.id} className="t-card" style={{ padding: 14 }}>
            <div style={{ display: "flex", justifyContent: "space-between", gap: 12 }}>
              <div>
                <div style={{ fontWeight: 600 }}>
                  {h.nama} {!h.aktif && <span className="t-hintsm">(nonaktif)</span>}
                </div>
                <div className="t-hintsm" style={{ wordBreak: "break-all" }}>
                  {h.url}
                </div>
                <div className="t-hintsm" style={{ marginTop: 4 }}>
                  {h.events.join(", ")}
                </div>
              </div>
              <div style={{ display: "flex", gap: 6, flexShrink: 0 }}>
                <Button variant="outline" onClick={() => handleTest(h.id)} loading={testMut.isPending}>
                  Tes
                </Button>
                <Button
                  variant="outline"
                  onClick={() => {
                    setSelected(h);
                    dispatch({ type: "reset_edit", payload: h });
                    setMode("edit");
                  }}
                >
                  Edit
                </Button>
                <Button
                  variant="outline"
                  onClick={() => {
                    setSelected(h);
                    setMode("delete");
                  }}
                >
                  Hapus
                </Button>
              </div>
            </div>
          </div>
        ))}
      </div>

      <Drawer
        open={mode === "create" || mode === "edit"}
        onClose={() => setMode(null)}
        icon="bell"
        title={mode === "create" ? "Webhook baru" : "Edit webhook"}
        footer={
          <>
            <Button variant="ghost" onClick={() => setMode(null)}>
              Batal
            </Button>
            <Button onClick={handleSave} loading={createMut.isPending || updateMut.isPending}>
              Simpan
            </Button>
          </>
        }
      >
        <div className="t-field">
          <Label className="text-sm">Nama</Label>
          <Input
            value={form.nama}
            onChange={(e) => dispatch({ type: "set_nama", value: e.target.value })}
          />
        </div>
        <div className="t-field">
          <Label className="text-sm">URL (HTTPS)</Label>
          <Input
            value={form.url}
            onChange={(e) => dispatch({ type: "set_url", value: e.target.value })}
            placeholder="https://…"
          />
        </div>
        <div className="t-field">
          <Label className="text-sm">Event</Label>
          <div style={{ display: "flex", flexDirection: "column", gap: 6 }}>
            {ALL_EVENTS.map((ev) => (
              <label key={ev.id} className="flex items-center gap-2 text-sm">
                <Checkbox
                  checked={form.events.includes(ev.id)}
                  onCheckedChange={() => dispatch({ type: "toggle_event", event: ev.id })}
                />
                {ev.label}
              </label>
            ))}
          </div>
        </div>
        <label className="flex items-center gap-2 text-sm">
          <Checkbox
            checked={form.aktif}
            onCheckedChange={(checked) => dispatch({ type: "set_aktif", value: checked === true })}
          />
          Aktif
        </label>
        {form.errorMsg && <div className="t-formerr">{form.errorMsg}</div>}
      </Drawer>

      <ConfirmDialog
        open={mode === "delete"}
        onOpenChange={(open) => {
          if (!open) setMode(null);
        }}
        variant="destructive"
        showReason={false}
        title="Hapus webhook?"
        confirmLabel="Hapus"
        busy={deleteMut.isPending}
        onConfirm={async () => {
          if (!selected) return false;
          try {
            await deleteMut.mutateAsync(selected.id);
            toast({ title: "Webhook dihapus" });
            return true;
          } catch (e) {
            toast({
              title: e instanceof ApiClientError ? e.message : "Gagal menghapus.",
            });
            return false;
          }
        }}
        description={
          selected
            ? `Hapus “${selected.nama}”? Endpoint tidak akan lagi menerima event.`
            : undefined
        }
      />
    </div>
  );
}

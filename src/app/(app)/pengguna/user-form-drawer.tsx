"use client";

import { useEffect, useReducer } from "react";
import { Button } from "@/presentation/components/ui/button";
import { Input } from "@/presentation/components/ui/input";
import { Label } from "@/presentation/components/ui/label";
import { useToast } from "@/presentation/hooks/use-toast";

import type { JenisKelamin, Role } from "@/core/entities/enums";
import { Drawer } from "@/presentation/components/drawer";
import { ApiClientError } from "@/presentation/lib/api-client";
import { useMenaraSyncStatus } from "@/presentation/hooks/use-menara-sync";
import { useCreateUser, useUpdateUser, type UserDTO } from "@/presentation/hooks/use-users";
import type { BidangDTO } from "@/presentation/hooks/use-bidang";
import { ROLE_META } from "./users-manager";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/presentation/components/ui/select";

const ALL_ROLES: Role[] = ["PEGAWAI", "ADMIN", "SUPERADMIN", "PIMPINAN"];
const USERNAME_REGEX = /^[a-zA-Z0-9._-]+$/;
const NOMOR_WA_REGEX = /^(\+?62|0)\d{7,13}$/;

const ROLE_DESCRIPTIONS: Record<Role, string> = {
  PEGAWAI: "Menangani tiket di bidangnya & menerima notifikasi",
  ADMIN: "Mengelola tiket dan pengguna di bidangnya",
  SUPERADMIN: "Akses penuh ke seluruh sistem",
  PIMPINAN: "Melihat laporan & ringkasan seluruh bidang",
};

interface Props {
  open: boolean;
  onClose: () => void;
  mode: "create" | "edit";
  bidangList: BidangDTO[];
  user?: UserDTO | null;
  currentUserId: string;
}

export type FormState = {
  nama: string;
  username: string;
  password: string;
  roles: Role[];
  bidangId: string;
  nipBps: string;
  nip: string;
  inisial: string;
  unitKerja: string;
  nomorWa: string;
  jenisKelamin: string;
  errorMsg: string | null;
};

type FormAction =
  | { type: "reset"; payload: Omit<FormState, "errorMsg"> }
  | { type: "set_field"; field: keyof Omit<FormState, "errorMsg" | "roles">; value: string }
  | { type: "toggle_role"; value: Role }
  | { type: "set_error"; msg: string | null };

function emptyFormState(): FormState {
  return {
    nama: "",
    username: "",
    password: "",
    roles: ["PEGAWAI"],
    bidangId: "",
    nipBps: "",
    nip: "",
    inisial: "",
    unitKerja: "",
    nomorWa: "",
    jenisKelamin: "",
    errorMsg: null,
  };
}

function fieldsFromUser(user: UserDTO): Omit<FormState, "errorMsg"> {
  return {
    nama: user.nama,
    username: user.username,
    password: "",
    roles: user.roles ?? [],
    bidangId: user.bidangId ?? "",
    nipBps: user.nipBps ?? "",
    nip: user.nip ?? "",
    inisial: user.inisial ?? "",
    unitKerja: user.unitKerja ?? "",
    nomorWa: user.nomorWa ?? "",
    jenisKelamin: user.jenisKelamin ?? "",
  };
}

function roleRequiresBidang(roles: Role[]): boolean {
  return roles.includes("ADMIN");
}

function reducer(state: FormState, action: FormAction): FormState {
  switch (action.type) {
    case "reset":
      return { ...action.payload, errorMsg: null };
    case "set_field":
      return { ...state, [action.field]: action.value, errorMsg: null };
    case "toggle_role": {
      const current = state.roles;
      const next = current.includes(action.value)
        ? current.filter((r) => r !== action.value)
        : [...current, action.value];
      return { ...state, roles: next, errorMsg: null };
    }
    case "set_error":
      return { ...state, errorMsg: action.msg };
    default:
      return state;
  }
}

/** `profilMenara`: kolom milik Menara tidak bisa diubah di sini, jadi kekosongannya tidak menahan Simpan. */
export function isValid(s: FormState, mode: "create" | "edit", profilMenara = false): boolean {
  if (!profilMenara) {
    if (!s.nama.trim() || s.nama.trim().length > 120) return false;
    if (!s.nipBps.trim()) return false;
    if (!s.nip.trim()) return false;
    if (!s.nomorWa.trim() || !NOMOR_WA_REGEX.test(s.nomorWa.trim())) return false;
  }
  if (mode === "create") {
    if (s.username.trim().length < 3 || s.username.trim().length > 40) return false;
    if (!USERNAME_REGEX.test(s.username.trim())) return false;
    if (s.password.length < 8 || s.password.length > 72) return false;
  } else {
    if (s.password.length > 0 && (s.password.length < 8 || s.password.length > 72)) return false;
  }
  if (s.roles.length === 0) return false;
  if (roleRequiresBidang(s.roles) && !s.bidangId) return false;
  if (s.inisial.trim().length > 4) return false;
  if (mode === "create" && !s.jenisKelamin) return false;
  return true;
}

export function UserFormDrawer({ open, onClose, mode, bidangList, user }: Props) {
  const [state, dispatch] = useReducer(reducer, emptyFormState());
  const { toast } = useToast();

  const createMutation = useCreateUser();
  const updateMutation = useUpdateUser(user?.id ?? "");

  useEffect(() => {
    if (!open) return;
    const payload = mode === "edit" && user ? fieldsFromUser(user) : {
      nama: "", username: "", password: "", roles: ["PEGAWAI"] as Role[],
      bidangId: "", nipBps: "", nip: "", inisial: "", unitKerja: "", nomorWa: "",
      jenisKelamin: "",
    };
    dispatch({ type: "reset", payload });
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, user?.id, mode]);

  const { data: sync } = useMenaraSyncStatus(mode === "edit");
  const profilMenara = mode === "edit" && sync?.readOnly === true && Boolean(user?.menaraPegawaiId);

  const valid = isValid(state, mode, profilMenara);
  const isPending = createMutation.isPending || updateMutation.isPending;

  async function handleSubmit() {
    dispatch({ type: "set_error", msg: null });
    try {
      if (mode === "create") {
        await createMutation.mutateAsync({
          nama: state.nama.trim(),
          username: state.username.trim(),
          password: state.password,
          roles: state.roles,
          bidangId: state.bidangId || null,
          nipBps: state.nipBps.trim(),
          nip: state.nip.trim(),
          inisial: state.inisial.trim() || null,
          unitKerja: state.unitKerja.trim() || null,
          nomorWa: state.nomorWa.trim(),
          jenisKelamin: state.jenisKelamin as JenisKelamin,
        });
        toast({ title: "Pengguna berhasil ditambahkan" });
      } else {
        if (!user) return;
        const patch: Record<string, unknown> = {};
        if (state.nama.trim() !== user.nama) patch.nama = state.nama.trim();
        const userRoles = user.roles ?? [];
        if (JSON.stringify([...state.roles].sort()) !== JSON.stringify([...userRoles].sort()))
          patch.roles = state.roles;
        const newBidangId = state.bidangId || null;
        if (newBidangId !== user.bidangId) patch.bidangId = newBidangId;
        const newNipBps = state.nipBps.trim() || null;
        if (newNipBps !== user.nipBps) patch.nipBps = newNipBps;
        const newNip = state.nip.trim() || null;
        if (newNip !== user.nip) patch.nip = newNip;
        const newInisial = state.inisial.trim() || null;
        if (newInisial !== user.inisial) patch.inisial = newInisial;
        const newUnitKerja = state.unitKerja.trim() || null;
        if (newUnitKerja !== user.unitKerja) patch.unitKerja = newUnitKerja;
        const newNomorWa = state.nomorWa.trim() || null;
        if (newNomorWa !== user.nomorWa) patch.nomorWa = newNomorWa;
        const newJenisKelamin = state.jenisKelamin || null;
        if (newJenisKelamin !== (user.jenisKelamin ?? null)) patch.jenisKelamin = newJenisKelamin;
        if (state.password) patch.password = state.password;

        await updateMutation.mutateAsync(patch as Parameters<typeof updateMutation.mutateAsync>[0]);
        toast({ title: "Data pengguna berhasil diperbarui" });
      }
      onClose();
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

  const title = mode === "create" ? "Tambah Pengguna" : "Ubah Pengguna";
  const desc =
    mode === "create"
      ? "Isi data akun pengguna baru."
      : "Ubah data akun. Username tidak dapat diubah.";

  const footer = (
    <>
      <Button variant="ghost" onClick={onClose} disabled={isPending}>
        Batal
      </Button>
      <Button onClick={handleSubmit} loading={isPending} disabled={!valid || isPending}>
        Simpan
      </Button>
    </>
  );

  return (
    <Drawer open={open} onClose={onClose} icon="users" title={title} desc={desc} footer={footer}>
      {profilMenara && (
        <div className="t-hintsm">
          Nama, NIP, NIP BPS, nomor WhatsApp, dan unit kerja dikelola di Menara. Ubah di Menara; data di sini
          mengikuti dalam sekitar 10 menit.
        </div>
      )}
      <div className="t-field">
        <Label className="text-sm" htmlFor="uf-nama">
          Nama Lengkap
        </Label>
        <Input
          id="uf-nama"
          disabled={profilMenara}
          value={state.nama}
          onChange={(e) => dispatch({ type: "set_field", field: "nama", value: e.target.value })}
          placeholder="Nama lengkap"
          maxLength={120}
          autoComplete="off"
        />
      </div>

      <div className="t-field">
        <Label className="text-sm" htmlFor="uf-username">
          Username
        </Label>
        <Input
          id="uf-username"
          value={state.username}
          onChange={(e) => dispatch({ type: "set_field", field: "username", value: e.target.value })}
          placeholder="username"
          disabled={mode === "edit"}
          maxLength={40}
          autoComplete="off"
        />
        {mode === "create" && (
          <div className="t-hintsm">Min. 3 karakter, hanya huruf, angka, titik, dan tanda hubung.</div>
        )}
      </div>

      <div className="t-field">
        <Label className="text-sm" htmlFor="uf-password">
          Kata Sandi
        </Label>
        <Input
          id="uf-password"
          type="password"
          value={state.password}
          onChange={(e) => dispatch({ type: "set_field", field: "password", value: e.target.value })}
          placeholder={mode === "create" ? "Kata sandi" : "Kosongkan jika tidak diubah"}
          autoComplete="new-password"
        />
        <div className="t-hintsm">
          {mode === "create" ? "Min. 8 karakter." : "Kosongkan jika tidak diubah."}
        </div>
      </div>

      {/* Role selector — card-style multi-select */}
      <div className="t-field">
        <Label className="text-sm">
          Peran <span style={{ color: "hsl(var(--feedback-danger))" }}>*</span>
        </Label>
        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 8, marginTop: 4 }}>
          {ALL_ROLES.map((r) => {
            const meta = ROLE_META[r];
            const isSelected = state.roles.includes(r);
            return (
              <button
                key={r}
                type="button"
                aria-pressed={isSelected}
                onClick={() => dispatch({ type: "toggle_role", value: r })}
                style={{
                  display: "flex",
                  alignItems: "flex-start",
                  gap: 10,
                  padding: "10px 12px",
                  border: `1.5px solid ${isSelected ? `hsl(${meta.hsl})` : "hsl(var(--border-default))"}`,
                  borderRadius: "var(--radius-md)",
                  background: isSelected ? `hsl(${meta.hsl} / .08)` : "hsl(var(--surface-raised))",
                  cursor: "pointer",
                  textAlign: "left",
                  transition: "border-color 150ms, background 150ms",
                  userSelect: "none",
                  width: "100%",
                }}
              >
                {/* Custom checkbox indicator */}
                <div
                  style={{
                    width: 16,
                    height: 16,
                    borderRadius: 4,
                    border: `2px solid ${isSelected ? `hsl(${meta.hsl})` : "hsl(var(--border-strong))"}`,
                    background: isSelected ? `hsl(${meta.hsl})` : "transparent",
                    flexShrink: 0,
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                    marginTop: 2,
                    transition: "all 150ms",
                  }}
                >
                  {isSelected && (
                    <svg width="9" height="9" viewBox="0 0 9 9" fill="none">
                      <path
                        d="M1.5 4.5L3.5 6.5L7.5 2.5"
                        stroke="white"
                        strokeWidth="1.5"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                      />
                    </svg>
                  )}
                </div>
                <div style={{ minWidth: 0 }}>
                  <div
                    style={{
                      fontSize: 13,
                      fontWeight: 600,
                      color: isSelected ? `hsl(${meta.hsl})` : "hsl(var(--content-primary))",
                      lineHeight: 1.3,
                    }}
                  >
                    {meta.label}
                  </div>
                  <div
                    style={{
                      fontSize: 11,
                      color: "hsl(var(--content-secondary))",
                      marginTop: 2,
                      lineHeight: 1.4,
                    }}
                  >
                    {ROLE_DESCRIPTIONS[r]}
                  </div>
                </div>
              </button>
            );
          })}
        </div>
        {state.roles.length === 0 && (
          <div className="t-hintsm" style={{ color: "hsl(var(--feedback-danger))" }}>
            Pilih minimal satu peran.
          </div>
        )}
      </div>

      {/* Bidang — shown for all users, optional unless ADMIN */}
      <div className="t-field">
        <Label className="text-sm" htmlFor="uf-bidang">
          Bidang{" "}
          {roleRequiresBidang(state.roles) ? (
            <span style={{ color: "hsl(var(--feedback-danger))" }}>*</span>
          ) : (
            <span style={{ color: "hsl(var(--content-secondary))" }}>(opsional)</span>
          )}
        </Label>
        <Select
          value={state.bidangId || "__none__"}
          onValueChange={(v) =>
            dispatch({ type: "set_field", field: "bidangId", value: v === "__none__" ? "" : v })
          }
        >
          <SelectTrigger id="uf-bidang">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="__none__">— Tanpa bidang —</SelectItem>
            {bidangList.map((b) => (
              <SelectItem key={b.id} value={b.id}>
                {b.label} — {b.namaLengkap}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
        {state.roles.includes("PEGAWAI") && (
          <div className="t-hintsm">
            Pegawai yang terdaftar di bidang ikut menerima notifikasi tiket baru & dapat ditugaskan menangani tiket.
          </div>
        )}
        {roleRequiresBidang(state.roles) && !state.bidangId && (
          <div className="t-hintsm" style={{ color: "hsl(var(--feedback-danger))" }}>
            Admin wajib memiliki bidang.
          </div>
        )}
      </div>

      <div className="t-field">
        <Label className="text-sm" htmlFor="uf-jeniskelamin">
          Jenis Kelamin{" "}
          {mode === "create" ? (
            <span style={{ color: "hsl(var(--feedback-danger))" }}>*</span>
          ) : (
            <span style={{ color: "hsl(var(--content-secondary))" }}>(opsional)</span>
          )}
        </Label>
        <Select
          value={state.jenisKelamin || "__none__"}
          onValueChange={(v) =>
            dispatch({
              type: "set_field",
              field: "jenisKelamin",
              value: v === "__none__" ? "" : v,
            })
          }
        >
          <SelectTrigger id="uf-jeniskelamin">
            <SelectValue placeholder="Pilih jenis kelamin" />
          </SelectTrigger>
          <SelectContent>
            {mode === "edit" && <SelectItem value="__none__">— Belum diisi —</SelectItem>}
            <SelectItem value="LAKI_LAKI">Laki-laki</SelectItem>
            <SelectItem value="PEREMPUAN">Perempuan</SelectItem>
          </SelectContent>
        </Select>
        <div className="t-hintsm">Dipakai untuk menyaring kandidat di kategori voting.</div>
      </div>

      <div className="t-field">
        <Label className="text-sm" htmlFor="uf-nip">
          NIP <span style={{ color: "hsl(var(--feedback-danger))" }}>*</span>
        </Label>
        <Input
          id="uf-nip"
          disabled={profilMenara}
          value={state.nip}
          onChange={(e) => dispatch({ type: "set_field", field: "nip", value: e.target.value })}
          placeholder="Nomor Induk Pegawai (nasional)"
          maxLength={40}
          autoComplete="off"
        />
      </div>

      <div className="t-field">
        <Label className="text-sm" htmlFor="uf-nipbps">
          NIP BPS <span style={{ color: "hsl(var(--feedback-danger))" }}>*</span>
        </Label>
        <Input
          id="uf-nipbps"
          disabled={profilMenara}
          value={state.nipBps}
          onChange={(e) => dispatch({ type: "set_field", field: "nipBps", value: e.target.value })}
          placeholder="NIP khusus BPS"
          maxLength={40}
          autoComplete="off"
        />
      </div>

      <div className="t-field">
        <Label className="text-sm" htmlFor="uf-nomorwa">
          Nomor WhatsApp <span style={{ color: "hsl(var(--feedback-danger))" }}>*</span>
        </Label>
        <Input
          id="uf-nomorwa"
          disabled={profilMenara}
          value={state.nomorWa}
          onChange={(e) => dispatch({ type: "set_field", field: "nomorWa", value: e.target.value })}
          placeholder="08xxxxxxxxxx"
          maxLength={16}
          autoComplete="off"
        />
        <div className="t-hintsm">
          Untuk penerima notifikasi tiket. Harus terdaftar di layanan reminder.
        </div>
      </div>

      <div className="t-field">
        <Label className="text-sm" htmlFor="uf-inisial">
          Inisial (opsional)
        </Label>
        <Input
          id="uf-inisial"
          value={state.inisial}
          onChange={(e) => dispatch({ type: "set_field", field: "inisial", value: e.target.value })}
          placeholder="Maks. 4 karakter"
          maxLength={4}
          autoComplete="off"
        />
        <div className="t-hintsm">Digunakan sebagai avatar teks. Maks. 4 karakter.</div>
      </div>

      <div className="t-field">
        <Label className="text-sm" htmlFor="uf-unitkerja">
          Unit Kerja (opsional)
        </Label>
        <Input
          id="uf-unitkerja"
          disabled={profilMenara}
          value={state.unitKerja}
          onChange={(e) => dispatch({ type: "set_field", field: "unitKerja", value: e.target.value })}
          placeholder="Nama unit kerja"
          maxLength={120}
          autoComplete="off"
        />
      </div>

      {state.errorMsg && (
        <div style={{ marginTop: 4, fontSize: 13, color: "hsl(var(--feedback-danger))" }}>
          {state.errorMsg}
        </div>
      )}
    </Drawer>
  );
}

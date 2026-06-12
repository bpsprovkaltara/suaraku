"use client";

import { useEffect, useState } from "react";
import { Button, Input, Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@bpsprovkaltara/design-system";

import type { Role } from "@/core/entities/enums";
import { Avatar } from "@/presentation/components/ticket-atoms";
import { Icon } from "@/presentation/components/icon";
import { useBidangList } from "@/presentation/hooks/use-bidang";
import { useUserList, type UserDTO } from "@/presentation/hooks/use-users";
import { UserFormModal } from "./user-form-modal";

export const ROLE_META: Record<Role, { label: string; hsl: string }> = {
  PEGAWAI: { label: "Pegawai", hsl: "220 9% 46%" },
  ADMIN: { label: "Admin", hsl: "214 89% 45%" },
  SUPERADMIN: { label: "Super Admin", hsl: "262 72% 52%" },
  PIMPINAN: { label: "Pimpinan", hsl: "38 92% 46%" },
};

function RolePill({ role }: { role: Role }) {
  const meta = ROLE_META[role];
  return (
    <span
      className="t-status"
      style={{
        background: `hsl(${meta.hsl} / .12)`,
        color: `hsl(${meta.hsl})`,
        padding: "2px 8px",
        fontSize: 11,
      }}
    >
      <span className="t-status__dot" style={{ background: `hsl(${meta.hsl})` }} />
      {meta.label}
    </span>
  );
}

type ModalState = { mode: "create" | "edit"; selected: UserDTO | null } | { mode: null; selected: null };

export function UsersManager({ currentUserId }: { currentUserId: string }) {
  const [role, setRole] = useState<Role | "">("");
  const [bidangId, setBidangId] = useState("");
  const [status, setStatus] = useState<"semua" | "aktif" | "nonaktif">("semua");
  const [search, setSearch] = useState("");
  const [debouncedSearch, setDebouncedSearch] = useState("");
  const [modal, setModal] = useState<ModalState>({ mode: null, selected: null });

  useEffect(() => {
    const t = setTimeout(() => setDebouncedSearch(search), 300);
    return () => clearTimeout(t);
  }, [search]);

  const { data: bidangList = [] } = useBidangList();
  const { data: users, isLoading } = useUserList({
    role: role === "" ? undefined : role,
    bidangId: bidangId || undefined,
    aktif: status === "semua" ? undefined : status === "aktif",
    search: debouncedSearch || undefined,
  });

  function openCreate() {
    setModal({ mode: "create", selected: null });
  }

  function openEdit(user: UserDTO) {
    setModal({ mode: "edit", selected: user });
  }

  function closeModal() {
    setModal({ mode: null, selected: null });
  }

  return (
    <div>
      <div className="t-pagehead" style={{ display: "flex", alignItems: "flex-start", justifyContent: "space-between", gap: 12 }}>
        <div>
          <h1>Manajemen Pengguna</h1>
          <p>Kelola akun pegawai dan admin beserta peran serta bidangnya.</p>
        </div>
        <Button onClick={openCreate} style={{ flexShrink: 0 }}>
          <Icon name="plus" size={15} /> Tambah Pengguna
        </Button>
      </div>

      <div className="t-issbar">
        <Select
          value={role === "" ? "__all__" : role}
          onValueChange={(v) => setRole(v === "__all__" ? "" : v as Role)}
        >
          <SelectTrigger size="sm">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="__all__">Semua peran</SelectItem>
            {(Object.keys(ROLE_META) as Role[]).map((r) => (
              <SelectItem key={r} value={r}>
                {ROLE_META[r].label}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>

        <Select
          value={bidangId === "" ? "__all__" : bidangId}
          onValueChange={(v) => setBidangId(v === "__all__" ? "" : v)}
        >
          <SelectTrigger size="sm">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="__all__">Semua bidang</SelectItem>
            {bidangList.map((b) => (
              <SelectItem key={b.id} value={b.id}>
                {b.label}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>

        <Select
          value={status}
          onValueChange={(v) => setStatus(v as "semua" | "aktif" | "nonaktif")}
        >
          <SelectTrigger size="sm">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="semua">Semua status</SelectItem>
            <SelectItem value="aktif">Aktif</SelectItem>
            <SelectItem value="nonaktif">Nonaktif</SelectItem>
          </SelectContent>
        </Select>

        <div style={{ flex: 1 }}>
          <Input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Cari nama atau username…"
          />
        </div>
      </div>

      <div className="t-isstable">
        {isLoading ? (
          <div style={{ padding: "28px 20px", fontSize: 13, color: "hsl(var(--content-tertiary))" }}>
            Memuat data…
          </div>
        ) : !users || users.length === 0 ? (
          <div className="t-empty">Tidak ada pengguna yang cocok.</div>
        ) : (
          users.map((u) => {
            const bidang = u.bidangId ? bidangList.find((b) => b.id === u.bidangId) : null;
            const avatarColor = bidang?.color ?? null;

            return (
              <div
                key={u.id}
                className="t-issrow"
                onClick={() => openEdit(u)}
                role="button"
                tabIndex={0}
                onKeyDown={(e) => { if (e.key === "Enter" || e.key === " ") openEdit(u); }}
              >
                <Avatar
                  inisial={u.inisial}
                  nama={u.nama}
                  color={avatarColor}
                  size={32}
                />

                <div className="t-issrow__main">
                  <div className="t-issrow__title">{u.nama}</div>
                  <div className="t-issrow__sub">
                    <span>@{u.username}</span>
                    {u.unitKerja && <span>{u.unitKerja}</span>}
                    {u.nip && <span>NIP {u.nip}</span>}
                    {bidang && u.role === "ADMIN" && (
                      <span
                        style={{
                          display: "inline-flex",
                          alignItems: "center",
                          gap: 4,
                          color: `hsl(${bidang.color})`,
                          fontWeight: 600,
                        }}
                      >
                        {bidang.label}
                      </span>
                    )}
                  </div>
                </div>

                <div className="t-issrow__right">
                  <RolePill role={u.role} />
                  {!u.aktif && (
                    <span
                      style={{
                        fontSize: 11,
                        fontWeight: 600,
                        color: "hsl(var(--content-tertiary))",
                        background: "hsl(var(--surface-sunken))",
                        border: "1px solid hsl(var(--border-subtle))",
                        borderRadius: 9999,
                        padding: "2px 8px",
                      }}
                    >
                      Nonaktif
                    </span>
                  )}
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={(e) => { e.stopPropagation(); openEdit(u); }}
                    aria-label={`Edit ${u.nama}`}
                  >
                    <Icon name="edit" size={15} />
                  </Button>
                </div>
              </div>
            );
          })
        )}
      </div>

      {modal.mode !== null && (
        <UserFormModal
          open
          onClose={closeModal}
          mode={modal.mode}
          bidangList={bidangList}
          user={modal.selected}
          currentUserId={currentUserId}
        />
      )}
    </div>
  );
}

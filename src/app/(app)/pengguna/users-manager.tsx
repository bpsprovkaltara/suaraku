"use client";

import { useEffect, useState } from "react";
import {
  Button,
  Input,
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@bpsprovkaltara/design-system";

import type { Role } from "@/core/entities/enums";
import { motion } from "motion/react";
import { fadeInUp, staggerContainer, transitionMedium } from "@/presentation/lib/motion";
import { Avatar } from "@/presentation/components/ticket-atoms";
import { Icon } from "@/presentation/components/icon";
import { TableRowsSkeleton } from "@/presentation/components/skeleton";
import { TablePagination } from "@/presentation/components/table-pagination";
import { useBidangList } from "@/presentation/hooks/use-bidang";
import { useUserList, type UserDTO } from "@/presentation/hooks/use-users";
import { UserFormDrawer } from "./user-form-drawer";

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
      <span
        className="t-status__dot"
        style={{ background: `hsl(${meta.hsl})` }}
      />
      {meta.label}
    </span>
  );
}

type DrawerState =
  | { mode: "create" | "edit"; selected: UserDTO | null }
  | { mode: null; selected: null };

const PAGE_SIZE = 12;

export function UsersManager({ currentUserId }: { currentUserId: string }) {
  const [role, setRole] = useState<Role | "">("");
  const [bidangId, setBidangId] = useState("");
  const [status, setStatus] = useState<"semua" | "aktif" | "nonaktif">("semua");
  const [search, setSearch] = useState("");
  const [debouncedSearch, setDebouncedSearch] = useState("");
  const [page, setPage] = useState(1);
  const [drawer, setDrawer] = useState<DrawerState>({
    mode: null,
    selected: null,
  });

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

  const total = users?.length ?? 0;
  const totalPages = Math.max(1, Math.ceil(total / PAGE_SIZE));
  const safePage = Math.min(page, totalPages);
  const paged = (users ?? []).slice(
    (safePage - 1) * PAGE_SIZE,
    safePage * PAGE_SIZE,
  );

  function openCreate() {
    setDrawer({ mode: "create", selected: null });
  }

  function openEdit(user: UserDTO) {
    setDrawer({ mode: "edit", selected: user });
  }

  function closeDrawer() {
    setDrawer({ mode: null, selected: null });
  }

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
          <h1>Manajemen Pengguna</h1>
          <p>Kelola akun pegawai dan admin beserta peran serta bidangnya.</p>
        </div>
        <Button onClick={openCreate} style={{ flexShrink: 0 }}>
          <Icon name="plus" size={15} /> Tambah Pengguna
        </Button>
      </div>

      <div className="t-filterbar">
        <div style={{ width: 148, flexShrink: 0 }}>
          <Select
            value={role === "" ? "__all__" : role}
            onValueChange={(v) => {
              setRole(v === "__all__" ? "" : (v as Role));
              setPage(1);
            }}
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
        </div>

        <div style={{ width: 160, flexShrink: 0 }}>
          <Select
            value={bidangId === "" ? "__all__" : bidangId}
            onValueChange={(v) => {
              setBidangId(v === "__all__" ? "" : v);
              setPage(1);
            }}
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
        </div>

        <div style={{ width: 150, flexShrink: 0 }}>
          <Select
            value={status}
            onValueChange={(v) => {
              setStatus(v as "semua" | "aktif" | "nonaktif");
              setPage(1);
            }}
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
        </div>

        <div style={{ flex: 1 }} />
        <div className="t-search">
          <Icon name="search" size={14} className="t-search__ico" />
          <Input
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              setPage(1);
            }}
            placeholder="Cari nama atau username…"
            style={{ paddingLeft: 32, height: 36 }}
          />
        </div>
      </div>

      {isLoading ? (
        <TableRowsSkeleton rows={6} cols={5} />
      ) : !users || users.length === 0 ? (
        <div className="t-empty">Tidak ada pengguna yang cocok.</div>
      ) : (
        <table className="t-mtable">
          <thead>
            <tr>
              <th>Pengguna</th>
              <th>Unit Kerja</th>
              <th>Bidang</th>
              <th>Peran</th>
              <th>Status</th>
              <th>Aksi</th>
            </tr>
          </thead>
          <motion.tbody variants={staggerContainer} initial="initial" animate="animate">
            {paged.map((u) => {
              const bidang = u.bidangId
                ? bidangList.find((b) => b.id === u.bidangId)
                : null;
              const avatarColor = bidang?.color ?? null;

              return (
                <motion.tr
                  key={u.id}
                  variants={fadeInUp}
                  transition={transitionMedium}
                  onClick={() => openEdit(u)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter" || e.key === " ") {
                      if (e.key === " ") e.preventDefault();
                      openEdit(u);
                    }
                  }}
                  tabIndex={0}
                  role="button"
                  aria-label={`Ubah ${u.nama}`}
                  style={{ cursor: "pointer" }}
                >
                  <td>
                    <div
                      style={{ display: "flex", alignItems: "center", gap: 10 }}
                    >
                      <Avatar
                        inisial={u.inisial}
                        nama={u.nama}
                        color={avatarColor}
                        size={32}
                      />
                      <div>
                        <div style={{ fontWeight: 600 }}>{u.nama}</div>
                        <div
                          style={{
                            fontSize: 11.5,
                            color: "hsl(var(--content-tertiary))",
                          }}
                        >
                          @{u.username}
                        </div>
                        {u.nip && (
                          <div
                            style={{
                              fontSize: 11.5,
                              color: "hsl(var(--content-tertiary))",
                            }}
                          >
                            NIP {u.nip}
                          </div>
                        )}
                        {u.nipBps && (
                          <div
                            style={{
                              fontSize: 11.5,
                              color: "hsl(var(--content-tertiary))",
                            }}
                          >
                            NIP BPS {u.nipBps}
                          </div>
                        )}
                      </div>
                    </div>
                  </td>
                  <td>{u.unitKerja ?? "—"}</td>
                  <td>
                    {bidang ? (
                      <span
                        style={{
                          color: `hsl(${bidang.color})`,
                          fontWeight: 600,
                        }}
                      >
                        {bidang.label}
                      </span>
                    ) : (
                      "—"
                    )}
                  </td>
                  <td>
                    <RolePill role={u.role} />
                  </td>
                  <td>
                    {u.aktif ? (
                      <span
                        style={{
                          fontSize: 11,
                          fontWeight: 600,
                          color: "hsl(var(--feedback-success))",
                          background: "hsl(var(--feedback-success) / .1)",
                          borderRadius: 9999,
                          padding: "2px 8px",
                        }}
                      >
                        Aktif
                      </span>
                    ) : (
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
                  </td>
                  <td
                    onClick={(e) => e.stopPropagation()}
                    onKeyDown={(e) => e.stopPropagation()}
                  >
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => openEdit(u)}
                      aria-label={`Edit ${u.nama}`}
                    >
                      <Icon name="edit" size={15} />
                    </Button>
                  </td>
                </motion.tr>
              );
            })}
          </motion.tbody>
        </table>
      )}

      {!isLoading && total > 0 && (
        <TablePagination
          page={safePage}
          totalPages={totalPages}
          total={total}
          unit="pengguna"
          onPageChange={setPage}
        />
      )}

      {drawer.mode !== null && (
        <UserFormDrawer
          open
          onClose={closeDrawer}
          mode={drawer.mode}
          bidangList={bidangList}
          user={drawer.selected}
          currentUserId={currentUserId}
        />
      )}
    </div>
  );
}

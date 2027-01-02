"use client";

import { useState } from "react";
import { Button } from "@/presentation/components/ui/button";
import { ConfirmDialog } from "@/presentation/components/ui/confirm-action-dialog";
import { Label } from "@/presentation/components/ui/label";
import { PageHeader } from "@/presentation/components/ui/page-header";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/presentation/components/ui/select";
import { StatusBadge } from "@/presentation/components/ui/status-badge";
import { useToast } from "@/presentation/hooks/use-toast";

import type { Role } from "@/core/entities/enums";
import { roleBadge, shouldShowTablePagination } from "@/presentation/lib/design-system-adapters";
import { MotionTableBody, MotionTableRow } from "@/presentation/components/motion-table";
import { fadeInUp, staggerContainer, transitionMedium } from "@/presentation/lib/motion";
import { Avatar } from "@/presentation/components/ticket-atoms";
import { ListToolbar, type ListToolbarActiveFilter } from "@/presentation/components/patterns/list-toolbar";
import { DataTableCard } from "@/presentation/components/patterns/data-table-card";
import { Table, TableCell, TableHead, TableHeader, TableRow } from "@/presentation/components/ui/table";
import { TableEmpty } from "@/presentation/components/ui/table-empty";
import { Icon } from "@/presentation/components/icon";
import { TableRowsSkeleton } from "@/presentation/components/skeleton";
import { TablePagination } from "@/presentation/components/ui/table-pagination";
import { useBidangList } from "@/presentation/hooks/use-bidang";
import { DEFAULT_PAGE_SIZE } from "@/presentation/lib/constants";
import { useBulkResetPasswords, useUserList, type BulkResetSummary, type UserDTO } from "@/presentation/hooks/use-users";
import { MenaraSyncPanel } from "./menara-sync-panel";
import { UserFormDrawer } from "./user-form-drawer";

export const ROLE_META: Record<Role, { label: string; hsl: string }> = {
  PEGAWAI: { label: "Pegawai", hsl: "220 9% 46%" },
  ADMIN: { label: "Admin", hsl: "214 89% 45%" },
  SUPERADMIN: { label: "Super Admin", hsl: "262 72% 52%" },
  PIMPINAN: { label: "Pimpinan", hsl: "38 92% 46%" },
};

function RolePill({ role }: { role: Role }) {
  const meta = roleBadge(role);
  return (
    <StatusBadge tone={meta.tone} className="px-2 py-0.5 text-[11px]">
      {meta.label}
    </StatusBadge>
  );
}

type DrawerState =
  | { mode: "create" | "edit"; selected: UserDTO | null }
  | { mode: null; selected: null };

const PAGE_SIZE = DEFAULT_PAGE_SIZE;

export function UsersManager({ currentUserId }: { currentUserId: string }) {
  const [role, setRole] = useState<Role | "">("");
  const [bidangId, setBidangId] = useState("");
  const [status, setStatus] = useState<"semua" | "aktif" | "nonaktif">("semua");
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);
  const [drawer, setDrawer] = useState<DrawerState>({
    mode: null,
    selected: null,
  });
  const [resetDialogOpen, setResetDialogOpen] = useState(false);
  const [resetResult, setResetResult] = useState<BulkResetSummary | null>(null);
  const { toast } = useToast();
  const bulkReset = useBulkResetPasswords();

  const { data: bidangList = [] } = useBidangList();
  const { data: users, isLoading, isError } = useUserList({
    role: role === "" ? undefined : role,
    bidangId: bidangId || undefined,
    aktif: status === "semua" ? undefined : status === "aktif",
    search: search || undefined,
  });

  const total = users?.length ?? 0;
  const totalPages = Math.max(1, Math.ceil(total / PAGE_SIZE));
  const safePage = Math.min(page, totalPages);
  const paged = (users ?? []).slice(
    (safePage - 1) * PAGE_SIZE,
    safePage * PAGE_SIZE,
  );

  const activeFilters: ListToolbarActiveFilter[] = [];
  function addFilter(key: string, label: string, clear: () => void) {
    activeFilters.push({ key, label, onRemove: () => { clear(); setPage(1); } });
  }
  if (role) addFilter("peran", `Peran: ${ROLE_META[role].label}`, () => setRole(""));
  if (bidangId) {
    const label = bidangList.find((b) => b.id === bidangId)?.label ?? bidangId;
    addFilter("bidang", `Bidang: ${label}`, () => setBidangId(""));
  }
  if (status !== "semua") {
    addFilter("status", `Status: ${status === "aktif" ? "Aktif" : "Nonaktif"}`, () => setStatus("semua"));
  }

  function resetFilters() {
    setSearch("");
    setRole("");
    setBidangId("");
    setStatus("semua");
    setPage(1);
  }

  function openCreate() {
    setDrawer({ mode: "create", selected: null });
  }

  function openEdit(user: UserDTO) {
    setDrawer({ mode: "edit", selected: user });
  }

  function closeDrawer() {
    setDrawer({ mode: null, selected: null });
  }

  async function handleBulkReset() {
    try {
      const summary = await bulkReset.mutateAsync();
      setResetResult(summary);
      toast({
        title: "Reset password selesai",
        description: `${summary.reset} direset · ${summary.terkirim} WA terkirim · ${summary.gagal} gagal · ${summary.dilewati} dilewati`,
      });
    } catch {
      toast({ title: "Gagal mereset password", description: "Terjadi kesalahan, coba lagi." });
    } finally {
      setResetDialogOpen(false);
    }
  }

  return (
    <div className="t-daftar">
      <div className="mb-[22px]">
        <PageHeader
          title="Manajemen Pengguna"
          description="Kelola akun pegawai dan admin beserta peran serta bidangnya."
          action={
            <div style={{ display: "flex", flexWrap: "wrap", gap: 8 }}>
              <Button
                variant="outline"
                onClick={() => { setResetResult(null); setResetDialogOpen(true); }}
                style={{ color: "hsl(var(--feedback-error))", borderColor: "hsl(var(--feedback-error) / .4)" }}
              >
                <Icon name="alert" size={15} /> Reset Password Massal
              </Button>
              <Button onClick={openCreate}>
                <Icon name="plus" size={15} /> Tambah Pengguna
              </Button>
            </div>
          }
        />
      </div>

      <ConfirmDialog
        open={resetDialogOpen}
        onOpenChange={(open) => {
          if (!open && !bulkReset.isPending) setResetDialogOpen(false);
        }}
        variant="destructive"
        showReason={false}
        title="Reset Password Massal"
        confirmLabel="Ya, Reset Semua"
        busy={bulkReset.isPending}
        onConfirm={handleBulkReset}
        description={
          <div className="space-y-2 text-sm text-content-secondary">
            <p>
              Tindakan ini akan mereset password semua user aktif yang memiliki nomor WhatsApp
              (kecuali akun Anda sendiri) dan mengirimkan password sementara via WA.
            </p>
            <ul className="list-disc space-y-1 pl-5">
              <li>User yang tidak punya nomor WA akan dilewati (tidak direset).</li>
              <li>Setiap user wajib mengganti password saat login berikutnya.</li>
              <li>Tindakan ini tidak dapat dibatalkan.</li>
            </ul>
            {resetResult ? (
              <p>
                Hasil terakhir: {resetResult.reset} direset, {resetResult.terkirim} WA terkirim,{" "}
                {resetResult.gagal} gagal, {resetResult.dilewati} dilewati.
              </p>
            ) : null}
          </div>
        }
      />

      <MenaraSyncPanel />

      <div className="mb-4">
        <ListToolbar
          search={{
            label: "Cari pengguna",
            placeholder: "Cari nama atau username…",
            defaultValue: search,
            live: true,
            onSubmit: (value) => {
              setSearch(value);
              setPage(1);
            },
          }}
          filters={
            <>
              <div className="space-y-1.5">
                <Label htmlFor="filter-peran">Peran</Label>
                <Select
                  value={role === "" ? "__all__" : role}
                  onValueChange={(value) => {
                    setRole(value === "__all__" ? "" : (value as Role));
                    setPage(1);
                  }}
                >
                  <SelectTrigger id="filter-peran" size="sm">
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
              <div className="space-y-1.5">
                <Label htmlFor="filter-bidang">Bidang</Label>
                <Select
                  value={bidangId === "" ? "__all__" : bidangId}
                  onValueChange={(value) => {
                    setBidangId(value === "__all__" ? "" : value);
                    setPage(1);
                  }}
                >
                  <SelectTrigger id="filter-bidang" size="sm">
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
              <div className="space-y-1.5">
                <Label htmlFor="filter-status">Status</Label>
                <Select
                  value={status}
                  onValueChange={(value) => {
                    setStatus(value as "semua" | "aktif" | "nonaktif");
                    setPage(1);
                  }}
                >
                  <SelectTrigger id="filter-status" size="sm">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="semua">Semua status</SelectItem>
                    <SelectItem value="aktif">Aktif</SelectItem>
                    <SelectItem value="nonaktif">Nonaktif</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </>
          }
          activeFilters={activeFilters}
          onReset={search || activeFilters.length > 0 ? resetFilters : undefined}
          summary={users ? `${total.toLocaleString("id-ID")} pengguna` : undefined}
        />
      </div>

      {isLoading ? (
        <TableRowsSkeleton rows={6} cols={5} />
      ) : isError ? (
        <div className="t-empty">Daftar pengguna gagal dimuat. Muat ulang halaman.</div>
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
                <TableHead>Pengguna</TableHead>
                <TableHead>Unit Kerja</TableHead>
                <TableHead>Bidang</TableHead>
                <TableHead>Peran</TableHead>
                <TableHead>Status</TableHead>
                <TableHead>Aksi</TableHead>
              </TableRow>
            </TableHeader>
            <MotionTableBody variants={staggerContainer} initial="initial" animate="animate">
              {total === 0 && <TableEmpty colSpan={6} title="Tidak ada pengguna yang cocok" />}
              {paged.map((u) => {
                const bidang = u.bidangId
                  ? bidangList.find((b) => b.id === u.bidangId)
                  : null;
                const avatarColor = bidang?.color ?? null;

                return (
                  <MotionTableRow
                    key={u.id}
                    variants={fadeInUp}
                    transition={transitionMedium}
                    onClick={() => openEdit(u)}
                    style={{ cursor: "pointer" }}
                  >
                    <TableCell>
                      <div
                        style={{ display: "flex", alignItems: "center", gap: 10 }}
                      >
                        <Avatar
                          inisial={u.inisial}
                          nama={u.nama}
                          color={avatarColor}
                          size={32}
                          foto={u.foto}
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
                    </TableCell>
                    <TableCell>{u.unitKerja ?? "—"}</TableCell>
                    <TableCell>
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
                    </TableCell>
                    <TableCell>
                      <div style={{ display: "flex", flexWrap: "wrap", gap: 4 }}>
                        {u.roles.map((r) => (
                          <RolePill key={r} role={r} />
                        ))}
                      </div>
                    </TableCell>
                    <TableCell>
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
                    </TableCell>
                    <TableCell
                      onClick={(e) => e.stopPropagation()}
                    >
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => openEdit(u)}
                        aria-label={`Edit ${u.nama}`}
                      >
                        <Icon name="edit" size={15} />
                      </Button>
                    </TableCell>
                  </MotionTableRow>
                );
              })}
            </MotionTableBody>
          </Table>
        </DataTableCard>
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

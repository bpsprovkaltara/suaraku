"use client";

import { useMemo } from "react";
import {
  Pagination,
  PaginationContent,
  PaginationItem,
  PaginationLink,
  PaginationNext,
  PaginationPrevious,
} from "@bpsprovkaltara/design-system";

// Shared table footer: row count on the left, page controls anchored to the
// bottom-right corner. The default Pagination is `w-full justify-center`, so
// `margin: 0, width: auto` is required to keep the buttons pinned right.
export function TablePagination({
  page,
  totalPages,
  total,
  unit = "item",
  onPageChange,
}: {
  page: number;
  totalPages: number;
  total: number;
  unit?: string;
  onPageChange: (page: number) => void;
}) {
  const pageNumbers = useMemo(() => {
    const pages: number[] = [];
    const start = Math.max(1, page - 2);
    const end = Math.min(totalPages, page + 2);
    for (let i = start; i <= end; i += 1) pages.push(i);
    return pages;
  }, [page, totalPages]);

  if (total === 0) return null;

  return (
    <div
      style={{
        display: "flex",
        alignItems: "center",
        justifyContent: "space-between",
        gap: 12,
        padding: "14px 4px 0",
      }}
    >
      <span style={{ fontSize: 12.5, color: "hsl(var(--content-tertiary))" }}>
        {total} {unit}
        {totalPages > 1 ? ` · halaman ${page} dari ${totalPages}` : ""}
      </span>
      {totalPages > 1 && (
        <Pagination style={{ margin: 0, width: "auto" }}>
          <PaginationContent>
            <PaginationItem>
              <PaginationPrevious
                href="#"
                onClick={(e) => {
                  e.preventDefault();
                  if (page > 1) onPageChange(page - 1);
                }}
                aria-disabled={page <= 1}
                style={page <= 1 ? { pointerEvents: "none", opacity: 0.5 } : undefined}
              />
            </PaginationItem>
            {pageNumbers.map((n) => (
              <PaginationItem key={n}>
                <PaginationLink
                  href="#"
                  isActive={n === page}
                  onClick={(e) => {
                    e.preventDefault();
                    onPageChange(n);
                  }}
                >
                  {n}
                </PaginationLink>
              </PaginationItem>
            ))}
            <PaginationItem>
              <PaginationNext
                href="#"
                onClick={(e) => {
                  e.preventDefault();
                  if (page < totalPages) onPageChange(page + 1);
                }}
                aria-disabled={page >= totalPages}
                style={
                  page >= totalPages ? { pointerEvents: "none", opacity: 0.5 } : undefined
                }
              />
            </PaginationItem>
          </PaginationContent>
        </Pagination>
      )}
    </div>
  );
}

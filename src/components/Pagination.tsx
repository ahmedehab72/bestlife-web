"use client";

import { useState } from "react";

export const PAGE_SIZE = 10;

export type PaginationProps = {
  /** zero-based page index */
  page: number;
  pageSize?: number;
  /** rows on the current page */
  count: number;
  /** total rows when known; otherwise pass hasMore */
  total?: number;
  hasMore?: boolean;
  loading?: boolean;
  onPage: (page: number) => void;
};

export function Pagination({ page, pageSize = PAGE_SIZE, count, total, hasMore, loading, onPage }: PaginationProps) {
  const from = count === 0 ? 0 : page * pageSize + 1;
  const to = page * pageSize + count;
  const next = total !== undefined ? to < total : !!hasMore;
  const btn = "rounded-full border border-line bg-surface px-4 py-1.5 disabled:opacity-40";
  return (
    <div className="flex items-center justify-between text-sm">
      <span className="text-muted">
        {count === 0 ? "No results" : total !== undefined ? `Showing ${from}–${to} of ${total.toLocaleString("en-US")}` : `Showing ${from}–${to}`}
      </span>
      <div className="flex items-center gap-2">
        <span className="text-xs text-muted">Page {page + 1}</span>
        <button type="button" disabled={page === 0 || loading} onClick={() => onPage(page - 1)} className={btn}>Prev</button>
        <button type="button" disabled={!next || loading} onClick={() => onPage(page + 1)} className={btn}>Next</button>
      </div>
    </div>
  );
}

/** Client-side paging. Page resets to 1 whenever `resetKey` changes (pass the search/filter values). */
export function usePaged<T>(rows: T[], pageSize = PAGE_SIZE, resetKey = "") {
  const [state, setState] = useState({ page: 0, key: resetKey });
  let page = state.page;
  if (state.key !== resetKey) { page = 0; setState({ page: 0, key: resetKey }); }
  const last = Math.max(0, Math.ceil(rows.length / pageSize) - 1);
  page = Math.min(page, last);
  const items = rows.slice(page * pageSize, page * pageSize + pageSize);
  const props: PaginationProps = {
    page, pageSize, count: items.length, total: rows.length,
    onPage: (p) => setState({ page: p, key: resetKey }),
  };
  return { items, props };
}

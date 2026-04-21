'use client';

interface PaginationProps {
  page: number;
  pageSize: number;
  total: number;
  onChange: (nextPage: number) => void;
}

export function Pagination({ page, pageSize, total, onChange }: PaginationProps) {
  const totalPages = Math.max(1, Math.ceil(total / pageSize));
  const canPrev = page > 1;
  const canNext = page < totalPages;

  return (
    <nav className="pagination" aria-label="分页">
      <button type="button" disabled={!canPrev} onClick={() => onChange(page - 1)}>
        上一页
      </button>
      <span>
        第 {page} / {totalPages} 页（共 {total} 篇）
      </span>
      <button type="button" disabled={!canNext} onClick={() => onChange(page + 1)}>
        下一页
      </button>
    </nav>
  );
}

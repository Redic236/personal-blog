'use client';

import Link from 'next/link';
import { usePathname, useSearchParams } from 'next/navigation';

interface UrlPaginationProps {
  page: number;
  pageSize: number;
  total: number;
}

export function UrlPagination({ page, pageSize, total }: UrlPaginationProps) {
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const totalPages = Math.max(1, Math.ceil(total / pageSize));
  const canPrev = page > 1;
  const canNext = page < totalPages;

  function hrefFor(target: number): string {
    const next = new URLSearchParams(searchParams.toString());
    if (target <= 1) next.delete('page');
    else next.set('page', String(target));
    const qs = next.toString();
    return qs ? `${pathname}?${qs}` : pathname;
  }

  return (
    <nav className="pagination" aria-label="分页">
      {canPrev ? (
        <Link className="pagination-link" href={hrefFor(page - 1)}>
          上一页
        </Link>
      ) : (
        <button type="button" disabled>
          上一页
        </button>
      )}
      <span>
        第 {page} / {totalPages} 页（共 {total} 篇）
      </span>
      {canNext ? (
        <Link className="pagination-link" href={hrefFor(page + 1)}>
          下一页
        </Link>
      ) : (
        <button type="button" disabled>
          下一页
        </button>
      )}
    </nav>
  );
}

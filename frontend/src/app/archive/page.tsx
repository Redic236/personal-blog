'use client';

import { useEffect, useMemo, useState } from 'react';
import { getArchiveGroups, listPosts } from '@/api/posts';
import { extractApiError } from '@/api/client';
import { PostCard } from '@/components/PostCard';
import { Skeleton, SkeletonPostList } from '@/components/Skeleton';
import type { ArchiveGroup, Post } from '@/types/api';

const MONTH_NAMES = [
  '1 月', '2 月', '3 月', '4 月', '5 月', '6 月',
  '7 月', '8 月', '9 月', '10 月', '11 月', '12 月',
];

function formatMonthLabel(month: string): string {
  const [y, m] = month.split('-').map(Number);
  if (!y || !m) return month;
  return `${y} 年 ${MONTH_NAMES[m - 1]}`;
}

function groupByYear(groups: ArchiveGroup[]): Map<number, ArchiveGroup[]> {
  const map = new Map<number, ArchiveGroup[]>();
  for (const g of groups) {
    const year = Number.parseInt(g.month.slice(0, 4), 10);
    if (!map.has(year)) map.set(year, []);
    map.get(year)!.push(g);
  }
  return map;
}

export default function ArchivePage() {
  const [groups, setGroups] = useState<ArchiveGroup[]>([]);
  const [loadingGroups, setLoadingGroups] = useState(true);
  const [groupsError, setGroupsError] = useState<string | null>(null);

  const [selectedMonth, setSelectedMonth] = useState<string | null>(null);
  const [monthPosts, setMonthPosts] = useState<Post[]>([]);
  const [loadingMonth, setLoadingMonth] = useState(false);
  const [monthError, setMonthError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    setLoadingGroups(true);
    setGroupsError(null);

    getArchiveGroups()
      .then((result) => {
        if (!cancelled) setGroups(result);
      })
      .catch((err: unknown) => {
        if (!cancelled) setGroupsError(extractApiError(err));
      })
      .finally(() => {
        if (!cancelled) setLoadingGroups(false);
      });

    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    if (!selectedMonth) {
      setMonthPosts([]);
      return;
    }

    let cancelled = false;
    setLoadingMonth(true);
    setMonthError(null);

    listPosts({ page: 1, pageSize: 100, yearMonth: selectedMonth })
      .then((result) => {
        if (!cancelled) setMonthPosts(result.items);
      })
      .catch((err: unknown) => {
        if (!cancelled) setMonthError(extractApiError(err));
      })
      .finally(() => {
        if (!cancelled) setLoadingMonth(false);
      });

    return () => {
      cancelled = true;
    };
  }, [selectedMonth]);

  const yearMap = useMemo(() => groupByYear(groups), [groups]);
  const sortedYears = useMemo(
    () => Array.from(yearMap.keys()).sort((a, b) => b - a),
    [yearMap]
  );

  return (
    <section className="archive-page">
      <h1>文章归档</h1>

      {groupsError && <p className="form-error" role="alert">{groupsError}</p>}
      {loadingGroups && (
        <div className="archive-month-grid">
          {Array.from({ length: 6 }).map((_, i) => (
            <Skeleton key={i} height={56} radius={10} />
          ))}
        </div>
      )}

      {!loadingGroups && !groupsError && groups.length === 0 && (
        <p className="home-empty">还没有已发布的文章</p>
      )}

      {sortedYears.map((year) => (
        <div key={year} className="archive-year-block">
          <h2 className="archive-year">{year}</h2>
          <div className="archive-month-grid">
            {yearMap.get(year)!.map((g) => {
              const active = g.month === selectedMonth;
              return (
                <button
                  key={g.month}
                  type="button"
                  className={active ? 'archive-month-card active' : 'archive-month-card'}
                  onClick={() => setSelectedMonth(active ? null : g.month)}
                >
                  <span className="archive-month-label">{formatMonthLabel(g.month)}</span>
                  <span className="archive-month-count">{g.count} 篇</span>
                </button>
              );
            })}
          </div>
        </div>
      ))}

      {selectedMonth && (
        <div className="archive-month-posts">
          <div className="archive-month-posts-header">
            <h2>{formatMonthLabel(selectedMonth)}</h2>
            <button
              type="button"
              className="archive-close"
              onClick={() => setSelectedMonth(null)}
            >
              收起
            </button>
          </div>

          {monthError && <p className="form-error" role="alert">{monthError}</p>}
          {loadingMonth && <SkeletonPostList count={3} />}
          {!loadingMonth && !monthError && monthPosts.length === 0 && (
            <p className="home-empty">该月没有文章</p>
          )}

          <ul className="post-list">
            {monthPosts.map((post) => (
              <li key={post.id}>
                <PostCard
                  post={post}
                  onLikeChange={(postId, liked, likesCount) => {
                    setMonthPosts((prev) =>
                      prev.map((p) =>
                        p.id === postId ? { ...p, likedByMe: liked, likesCount } : p
                      )
                    );
                  }}
                />
              </li>
            ))}
          </ul>
        </div>
      )}
    </section>
  );
}

'use client';

import { useEffect, useMemo, useState } from 'react';
import { listPosts } from '@/api/posts';
import { extractApiError } from '@/api/client';
import { useDebounce } from '@/hooks/useDebounce';
import { PostCard } from '@/components/PostCard';
import { Pagination } from '@/components/Pagination';
import type { Post } from '@/types/api';

const PAGE_SIZE = 10;
const ALL_CATEGORIES = '__all__';

export default function HomePage() {
  const [items, setItems] = useState<Post[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [category, setCategory] = useState<string>(ALL_CATEGORIES);
  const [searchInput, setSearchInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [knownCategories, setKnownCategories] = useState<string[]>([]);

  const debouncedKeyword = useDebounce(searchInput.trim(), 300);

  useEffect(() => {
    setPage(1);
  }, [category, debouncedKeyword]);

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    setError(null);

    listPosts({
      page,
      pageSize: PAGE_SIZE,
      category: category === ALL_CATEGORIES ? null : category,
      keyword: debouncedKeyword || null,
    })
      .then((result) => {
        if (cancelled) return;
        setItems(result.items);
        setTotal(result.total);
        setKnownCategories((prev) => {
          const merged = new Set(prev);
          for (const p of result.items) {
            if (p.category) merged.add(p.category);
          }
          return Array.from(merged).sort((a, b) => a.localeCompare(b, 'zh-Hans-CN'));
        });
      })
      .catch((err: unknown) => {
        if (!cancelled) setError(extractApiError(err));
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [page, category, debouncedKeyword]);

  const categoryTabs = useMemo(() => {
    const set = new Set(knownCategories);
    if (category !== ALL_CATEGORIES) set.add(category);
    return [ALL_CATEGORIES, ...Array.from(set)];
  }, [knownCategories, category]);

  return (
    <section>
      <div className="home-toolbar">
        <input
          type="search"
          className="home-search"
          placeholder="搜索标题或内容"
          value={searchInput}
          onChange={(e) => setSearchInput(e.target.value)}
        />
      </div>

      <div className="category-tabs" role="tablist">
        {categoryTabs.map((tab) => {
          const active = tab === category;
          return (
            <button
              key={tab}
              type="button"
              role="tab"
              aria-selected={active}
              className={active ? 'category-tab active' : 'category-tab'}
              onClick={() => setCategory(tab)}
            >
              {tab === ALL_CATEGORIES ? '全部' : tab}
            </button>
          );
        })}
      </div>

      {error && <p className="form-error" role="alert">{error}</p>}

      {loading && items.length === 0 && <p className="home-empty">加载中…</p>}

      {!loading && !error && items.length === 0 && (
        <p className="home-empty">暂无文章</p>
      )}

      <ul className="post-list">
        {items.map((post) => (
          <li key={post.id}>
            <PostCard
              post={post}
              onLikeChange={(postId, liked, likesCount) => {
                setItems((prev) =>
                  prev.map((p) => (p.id === postId ? { ...p, likedByMe: liked, likesCount } : p))
                );
              }}
            />
          </li>
        ))}
      </ul>

      {total > 0 && (
        <Pagination page={page} pageSize={PAGE_SIZE} total={total} onChange={setPage} />
      )}
    </section>
  );
}

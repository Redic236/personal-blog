'use client';

import { useEffect, useRef, useState } from 'react';
import { usePathname, useRouter, useSearchParams } from 'next/navigation';
import { useDebounce } from '@/hooks/useDebounce';

interface HomeToolbarProps {
  categories: string[];
  currentCategory: string | null;
  initialKeyword: string;
}

const ALL_TAB = '__all__';

export function HomeToolbar({
  categories,
  currentCategory,
  initialKeyword,
}: HomeToolbarProps) {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();

  const [input, setInput] = useState(initialKeyword);
  const debounced = useDebounce(input.trim(), 300);
  const lastPushedRef = useRef(initialKeyword);

  useEffect(() => {
    if (debounced === lastPushedRef.current) return;
    lastPushedRef.current = debounced;

    const next = new URLSearchParams(searchParams.toString());
    if (debounced) next.set('keyword', debounced);
    else next.delete('keyword');
    next.delete('page');
    const qs = next.toString();
    router.push(qs ? `${pathname}?${qs}` : pathname);
  }, [debounced, pathname, router, searchParams]);

  function selectCategory(cat: string | null): void {
    const next = new URLSearchParams(searchParams.toString());
    if (cat) next.set('category', cat);
    else next.delete('category');
    next.delete('page');
    const qs = next.toString();
    router.push(qs ? `${pathname}?${qs}` : pathname);
  }

  const tabs: (string | null)[] = [null, ...categories];
  if (currentCategory && !categories.includes(currentCategory)) {
    tabs.push(currentCategory);
  }

  return (
    <>
      <div className="home-toolbar">
        <input
          type="search"
          className="home-search"
          placeholder="搜索标题或内容"
          value={input}
          onChange={(e) => setInput(e.target.value)}
        />
      </div>
      <div className="category-tabs" role="tablist">
        {tabs.map((tab) => {
          const active = tab === currentCategory;
          return (
            <button
              key={tab ?? ALL_TAB}
              type="button"
              role="tab"
              aria-selected={active}
              className={active ? 'category-tab active' : 'category-tab'}
              onClick={() => selectCategory(tab)}
            >
              {tab ?? '全部'}
            </button>
          );
        })}
      </div>
    </>
  );
}

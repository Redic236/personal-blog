import { serverListPublishedPosts } from '@/lib/serverApi';
import { PostCard } from '@/components/PostCard';
import { UrlPagination } from '@/components/UrlPagination';
import { HomeToolbar } from './HomeToolbar';

const PAGE_SIZE = 10;

interface HomePageProps {
  searchParams: Promise<{
    page?: string;
    category?: string;
    keyword?: string;
  }>;
}

export default async function HomePage({ searchParams }: HomePageProps) {
  const sp = await searchParams;

  const page = Math.max(1, Number.parseInt(sp.page ?? '1', 10) || 1);
  const category = sp.category?.trim() || undefined;
  const keyword = sp.keyword?.trim() || undefined;

  const { items, total } = await serverListPublishedPosts({
    page,
    pageSize: PAGE_SIZE,
    category,
    keyword,
  });

  const derivedCategories = Array.from(
    new Set(items.map((p) => p.category).filter((c): c is string => Boolean(c)))
  ).sort((a, b) => a.localeCompare(b, 'zh-Hans-CN'));

  return (
    <section>
      <HomeToolbar
        categories={derivedCategories}
        currentCategory={category ?? null}
        initialKeyword={keyword ?? ''}
      />

      {items.length === 0 && (
        <p className="home-empty">
          {keyword || category ? '没有匹配的文章' : '暂无文章'}
        </p>
      )}

      <ul className="post-list">
        {items.map((post, idx) => (
          <li key={post.id}>
            <PostCard post={post} priority={idx === 0} />
          </li>
        ))}
      </ul>

      {total > 0 && <UrlPagination page={page} pageSize={PAGE_SIZE} total={total} />}
    </section>
  );
}

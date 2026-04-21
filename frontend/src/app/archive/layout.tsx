import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: '归档',
  description: '按月份浏览历史文章',
};

export default function ArchiveLayout({ children }: { children: React.ReactNode }) {
  return children;
}

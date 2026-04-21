import type { Metadata } from 'next';
import { Providers } from './providers';
import { AppHeader } from '@/components/AppHeader';
import { getSiteUrl } from '@/lib/site';
import 'highlight.js/styles/github.css';
import './globals.css';

const SITE_URL = getSiteUrl();

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: {
    default: '个人博客',
    template: '%s · 个人博客',
  },
  description: '分享技术与生活',
  alternates: {
    types: {
      'application/rss+xml': '/rss.xml',
    },
  },
  openGraph: {
    type: 'website',
    siteName: '个人博客',
    locale: 'zh_CN',
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="zh-CN">
      <body>
        <Providers>
          <div className="app-shell">
            <AppHeader />
            <main className="app-main">{children}</main>
          </div>
        </Providers>
      </body>
    </html>
  );
}

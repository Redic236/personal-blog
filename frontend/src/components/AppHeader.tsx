'use client';

import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { useAuth } from '@/auth/AuthContext';
import { Avatar } from './Avatar';

interface NavItemProps {
  href: string;
  exact?: boolean;
  children: React.ReactNode;
}

function NavItem({ href, exact, children }: NavItemProps) {
  const pathname = usePathname();
  const active = exact ? pathname === href : pathname === href || pathname?.startsWith(`${href}/`);
  return (
    <Link href={href} className={active ? 'active' : undefined}>
      {children}
    </Link>
  );
}

export function AppHeader() {
  const { isAuthenticated, user, logout, hydrated } = useAuth();
  const router = useRouter();

  const handleLogout = (): void => {
    logout();
    router.push('/');
  };

  return (
    <header className="app-header">
      <Link href="/" className="brand">
        个人博客
      </Link>
      <nav className="app-nav">
        <NavItem href="/" exact>
          首页
        </NavItem>
        <NavItem href="/archive">归档</NavItem>
        <a href="/rss.xml" target="_blank" rel="noreferrer" className="rss-link" title="RSS 订阅">
          RSS
        </a>
        {hydrated && isAuthenticated && <NavItem href="/write">写文章</NavItem>}
        {hydrated && isAuthenticated && <NavItem href="/profile">个人中心</NavItem>}
        {hydrated && !isAuthenticated && <NavItem href="/login">登录</NavItem>}
        {hydrated && !isAuthenticated && <NavItem href="/register">注册</NavItem>}
        {hydrated && isAuthenticated && user && (
          <span className="user-label">
            <Avatar username={user.username} avatar={user.avatar} size={28} />
            <span>{user.username}</span>
            <button type="button" onClick={handleLogout}>
              登出
            </button>
          </span>
        )}
      </nav>
    </header>
  );
}

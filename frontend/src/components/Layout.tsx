import { Suspense } from 'react';
import { Link, NavLink, Outlet, useNavigate } from 'react-router-dom';
import { useAuth } from '../auth/AuthContext';
import { Avatar } from './Avatar';

export function Layout() {
  const { isAuthenticated, user, logout } = useAuth();
  const navigate = useNavigate();

  const handleLogout = () => {
    logout();
    navigate('/');
  };

  return (
    <div className="app-shell">
      <header className="app-header">
        <Link to="/" className="brand">
          个人博客
        </Link>
        <nav className="app-nav">
          <NavLink to="/" end>
            首页
          </NavLink>
          <NavLink to="/archive">归档</NavLink>
          <a href="/rss.xml" target="_blank" rel="noreferrer" className="rss-link" title="RSS 订阅">
            RSS
          </a>
          {isAuthenticated && <NavLink to="/write">写文章</NavLink>}
          {isAuthenticated && <NavLink to="/profile">个人中心</NavLink>}
          {!isAuthenticated && <NavLink to="/login">登录</NavLink>}
          {!isAuthenticated && <NavLink to="/register">注册</NavLink>}
          {isAuthenticated && user && (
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
      <main className="app-main">
        <Suspense fallback={<p className="home-empty">加载中…</p>}>
          <Outlet />
        </Suspense>
      </main>
    </div>
  );
}

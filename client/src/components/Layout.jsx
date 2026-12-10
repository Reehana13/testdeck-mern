import { Link, NavLink, Outlet } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.jsx';

export default function Layout() {
  const { user, logout } = useAuth();
  return (
    <div className="app-shell">
      <header className="topbar">
        <Link to="/" className="brand">
          <img src="/favicon.svg" alt="" width="26" height="26" />
          <span>TestDeck</span>
        </Link>
        <nav className="topnav">
          <NavLink to="/" end>Projects</NavLink>
        </nav>
        <div className="user-menu">
          <span className="avatar" aria-hidden="true">{user?.name?.[0]?.toUpperCase()}</span>
          <span className="user-name">{user?.name}</span>
          <button className="btn btn-ghost btn-sm" onClick={logout}>Sign out</button>
        </div>
      </header>
      <main className="container">
        <Outlet />
      </main>
    </div>
  );
}

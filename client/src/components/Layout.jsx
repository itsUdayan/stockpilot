import { Link, NavLink, Outlet } from 'react-router-dom';

const NAV_ITEMS = [
  { to: '/dashboard', label: 'Dashboard', icon: '▦' },
  { to: '/products', label: 'Products', icon: '◫' },
  { to: '/movements', label: 'Stock history', icon: '⇅' },
];

export default function Layout() {
  return (
    <div className="shell">
      <aside className="sidebar">
        <NavLink to="/dashboard" className="brand">
          <span className="brand-mark">◆</span> StockPilot
        </NavLink>
        <nav className="side-nav">
          {NAV_ITEMS.map((item) => (
            <NavLink key={item.to} to={item.to}>
              <span aria-hidden="true">{item.icon}</span> {item.label}
            </NavLink>
          ))}
        </nav>
        <Link to="/products/new" className="btn btn-primary btn-block sidebar-cta">
          + New product
        </Link>
      </aside>
      <main className="content">
        <Outlet />
      </main>
    </div>
  );
}

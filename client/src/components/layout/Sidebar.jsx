import { NavLink } from 'react-router-dom';
import { LogOut } from 'lucide-react';
import { NAV } from '../../config/nav.js';
import { useAuth } from '../../context/AuthContext.jsx';
import { useMeta } from '../../context/MetaContext.jsx';

export default function Sidebar({ open, onClose }) {
  const { user, logout } = useAuth();
  const { settings } = useMeta();
  const items = NAV.filter((n) => n.roles.includes(user.role));
  return (
    <>
      <aside className={`sidebar no-print ${open ? 'open' : ''}`}>
        <div className="brand">
          <div className="brand-logo">{(settings?.schoolName || 'S')[0]}</div>
          <span className="brand-name">{settings?.schoolName || 'School'}</span>
        </div>
        <nav className="nav">
          {items.map(({ to, label, icon: Icon, end }) => (
            <NavLink key={to} to={to} end={end} onClick={onClose} className={({ isActive }) => `nav-item ${isActive ? 'active' : ''}`} title={label}>
              <Icon /><span>{label}</span>
            </NavLink>
          ))}
        </nav>
        <button type="button" className="nav-item" onClick={logout} title="Log out"><LogOut /><span>Log out</span></button>
      </aside>
      <div className={`sidebar-backdrop ${open ? 'show' : ''}`} onClick={onClose} />
    </>
  );
}

import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Menu, Search, Sun, Moon } from 'lucide-react';
import { useAuth } from '../../context/AuthContext.jsx';
import { useTheme } from '../../context/ThemeContext.jsx';
import { ROLE_LABEL } from '../../config/constants.js';
import Avatar from '../ui/Avatar.jsx';

export default function Topbar({ onMenu }) {
  const { user } = useAuth();
  const { theme, toggle } = useTheme();
  const nav = useNavigate();
  const [q, setQ] = useState('');
  const submit = (e) => {
    e.preventDefault();
    if (q.trim()) nav(`/students?q=${encodeURIComponent(q.trim())}`);
  };
  return (
    <header className="topbar no-print">
      <button type="button" className="icon-btn menu-btn" onClick={onMenu} aria-label="Open menu"><Menu /></button>
      <form className="search" onSubmit={submit}>
        <Search />
        <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search students by name or admission no." />
      </form>
      <div className="spacer" />
      <button type="button" className="icon-btn" onClick={toggle} aria-label="Toggle theme" title="Switch light / dark">
        {theme === 'dark' ? <Sun /> : <Moon />}
      </button>
      <div className="user-chip">
        <Avatar name={user.name} size="sm" />
        <div className="who"><strong>{user.name}</strong><small>{ROLE_LABEL[user.role]}</small></div>
      </div>
    </header>
  );
}

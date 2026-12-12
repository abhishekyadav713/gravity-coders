import { useEffect, useState } from 'react';
import { NavLink, Outlet, useLocation } from 'react-router-dom';
import {
  BellRing, Bot, ClipboardCheck, Flame, Info, LayoutDashboard, MapPinned, Menu, Ruler, ShieldAlert, Truck, UserCog, X,
} from 'lucide-react';
import { useApp } from '../context/AppContext.jsx';
import { DISCLAIMER } from '../data/constants.js';

const NAV = [
  { to: '/', label: 'Dashboard', icon: LayoutDashboard, end: true },
  { to: '/predict', label: 'Risk prediction', icon: Flame },
  { to: '/map', label: 'Risk map', icon: MapPinned },
  { to: '/burned-area', label: 'Burned area', icon: Ruler },
  { to: '/agent', label: 'AI early-warning agent', icon: Bot },
  { to: '/alerts', label: 'Alerts', icon: BellRing },
  { to: '/checklist', label: 'Response checklist', icon: ClipboardCheck },
  { to: '/resources', label: 'Resources', icon: Truck },
  { to: '/about', label: 'About project', icon: Info },
];

export default function MainLayout() {
  const [open, setOpen] = useState(false);
  const { role, setRole } = useApp();
  const location = useLocation();

  useEffect(() => {
    setOpen(false);
    window.scrollTo(0, 0);
  }, [location.pathname]);

  return (
    <div className="app">
      <aside className={`sidebar ${open ? 'open' : ''}`} aria-label="Primary">
        <div className="brand">
          <Flame size={26} aria-hidden="true" />
          <div>
            <strong>WildfireGuard AI</strong>
            <span className="small muted">Risk prediction and early warning</span>
          </div>
          <button className="icon-btn mobile-only" onClick={() => setOpen(false)} aria-label="Close menu"><X size={20} /></button>
        </div>
        <nav>
          {NAV.map(({ to, label, icon: Icon, end }) => (
            <NavLink key={to} to={to} end={end} className={({ isActive }) => `nav-link ${isActive ? 'active' : ''}`}>
              <Icon size={18} aria-hidden="true" />
              {label}
            </NavLink>
          ))}
        </nav>
        <p className="side-note small"><ShieldAlert size={14} aria-hidden="true" /> {DISCLAIMER}</p>
      </aside>
      {open && <div className="scrim" onClick={() => setOpen(false)} aria-hidden="true" />}

      <div className="main">
        <header className="topbar">
          <button className="icon-btn mobile-only" onClick={() => setOpen(true)} aria-label="Open menu"><Menu size={22} /></button>
          <span className="topbar-title">AI-Powered Wildfire Risk Prediction and Early-Warning System</span>
          <label className="role">
            <UserCog size={16} aria-hidden="true" />
            <span className="sr">Demo role</span>
            <select value={role} onChange={(e) => setRole(e.target.value)}>
              <option value="viewer">Viewer (demo)</option>
              <option value="officer">Duty officer (demo)</option>
            </select>
          </label>
        </header>
        <main className="content">
          <Outlet />
        </main>
      </div>
    </div>
  );
}

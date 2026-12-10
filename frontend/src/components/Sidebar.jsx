import { CalendarDays, CircleHelp, LayoutDashboard, LogOut, Plus, Users, X } from "lucide-react";
import { NavLink } from "react-router-dom";
import "./Sidebar.css";

const links = [
  { to: "/dashboard", label: "Overview", icon: LayoutDashboard },
  { to: "/events", label: "Events", icon: CalendarDays },
];

export default function Sidebar({ open, onClose, onLogout }) {
  return (
    <>
      <button className={`sidebar-backdrop${open ? " is-open" : ""}`} aria-label="Close navigation" onClick={onClose} />
      <aside className={`sidebar${open ? " sidebar--open" : ""}`} aria-label="Main navigation">
        <div className="sidebar__brand">
          <span className="brand-mark">E</span>
          <span>EventFlow</span>
          <button className="icon-button sidebar__close" aria-label="Close navigation" onClick={onClose}><X size={19} /></button>
        </div>
        <span className="sidebar__caption">Workspace</span>
        <nav className="sidebar__nav">
          {links.map(({ to, label, icon: Icon }) => (
            <NavLink key={to} to={to} onClick={onClose} className={({ isActive }) => `sidebar__link${isActive ? " is-active" : ""}`}>
              <Icon size={18} aria-hidden="true" /><span>{label}</span>
            </NavLink>
          ))}
          <NavLink to="/events/new" onClick={onClose} className={({ isActive }) => `sidebar__link${isActive ? " is-active" : ""}`}>
            <Plus size={18} aria-hidden="true" /><span>Create event</span>
          </NavLink>
        </nav>
        <div className="sidebar__footer">
          <a className="sidebar__link" href="mailto:support@eventflow.app"><CircleHelp size={18} /><span>Help & support</span></a>
          <button className="sidebar__link sidebar__logout" onClick={onLogout}><LogOut size={18} /><span>Sign out</span></button>
          <span className="sidebar__version"><Users size={14} /> Organizer workspace</span>
        </div>
      </aside>
    </>
  );
}

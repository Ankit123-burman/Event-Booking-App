import { Bell, Menu, Search } from "lucide-react";
import { useLocation } from "react-router-dom";
import useAuth from "../context/useAuth.js";
import "./Navbar.css";

const pageNames = {
  "/dashboard": "Overview",
  "/events": "Events",
  "/events/new": "Create event",
};

export default function Navbar({ onMenu }) {
  const { user } = useAuth();
  const location = useLocation();
  const path = location.pathname;
  const title = pageNames[path] || (path.includes("/events/") ? "Event workspace" : "Organizer workspace");
  const initials = user?.name?.trim()?.slice(0, 1)?.toUpperCase() || "O";

  return (
    <header className="navbar">
      <button className="navbar__menu icon-button" aria-label="Open navigation" onClick={onMenu}><Menu size={21} /></button>
      <div className="navbar__title">{title}</div>
      <div className="navbar__actions">
        <button className="navbar__icon icon-button" aria-label="Search events" onClick={() => document.querySelector("#event-search")?.focus()}><Search size={18} /></button>
        <button className="navbar__icon icon-button" aria-label="Notifications"><Bell size={18} /></button>
        <span className="navbar__avatar" aria-label={`${user?.name || "Organizer"} account`}>{initials}</span>
      </div>
    </header>
  );
}

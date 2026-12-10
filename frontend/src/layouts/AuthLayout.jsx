import { Link, Outlet } from "react-router-dom";
import { CalendarDays } from "lucide-react";
import "./AuthLayout.css";

export default function AuthLayout() {
  return (
    <main className="auth-layout">
      <Link to="/login" className="auth-layout__brand"><span><CalendarDays size={18} /></span>EventFlow</Link>
      <section className="auth-layout__card"><Outlet /></section>
      <p className="auth-layout__footer">Simple tools for events that bring people together.</p>
    </main>
  );
}

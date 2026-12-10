import { useState } from "react";
import { Outlet, useNavigate } from "react-router-dom";
import toast from "react-hot-toast";
import Navbar from "../components/Navbar.jsx";
import Sidebar from "../components/Sidebar.jsx";
import useAuth from "../context/useAuth.js";
import "./DashboardLayout.css";

export default function DashboardLayout() {
  const [menuOpen, setMenuOpen] = useState(false);
  const { logout } = useAuth();
  const navigate = useNavigate();

  const handleLogout = async () => {
    try {
      await logout();
    } catch {
      toast.error("Couldn't sign out. Please try again.");
      return;
    }
    toast.success("You have signed out.");
    navigate("/login", { replace: true });
  };

  return (
    <div className="dashboard-shell">
      <Sidebar open={menuOpen} onClose={() => setMenuOpen(false)} onLogout={handleLogout} />
      <div className="dashboard-shell__main">
        <Navbar onMenu={() => setMenuOpen(true)} />
        <main className="dashboard-shell__content"><Outlet /></main>
      </div>
    </div>
  );
}

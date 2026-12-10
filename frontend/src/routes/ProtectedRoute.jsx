import { Navigate, Outlet, useLocation } from "react-router-dom";
import { LoadingState } from "../components/AsyncState.jsx";
import useAuth from "../context/useAuth.js";

export default function ProtectedRoute() {
  const { user, isPending } = useAuth();
  const location = useLocation();
  if (isPending) return <LoadingState label="Checking your session..." />;
  if (!user) return <Navigate to="/login" replace state={{ from: location.pathname }} />;
  if (user.role !== "organizer") return <Navigate to="/login" replace />;
  return <Outlet />;
}

import { Suspense, lazy } from "react";
import { BrowserRouter, Navigate, Outlet, Route, Routes, useLocation } from "react-router-dom";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { Toaster } from "react-hot-toast";
import { AuthProvider } from "./context/AuthContext.jsx";
import useAuth from "./context/useAuth.js";
import AuthLayout from "./layouts/AuthLayout.jsx";
import DashboardLayout from "./layouts/DashboardLayout.jsx";
import ProtectedRoute from "./routes/ProtectedRoute.jsx";
import { LoadingState } from "./components/AsyncState.jsx";
const LoginPage = lazy(() => import("./pages/auth/LoginPage.jsx"));
const RegistrationPage = lazy(() => import("./pages/auth/RegistrationPage.jsx"));
const DashboardPage = lazy(() => import("./pages/dashboard/DashboardPage.jsx"));
const EventsPage = lazy(() => import("./pages/events/EventsPage.jsx"));
const EventFormPage = lazy(() => import("./pages/events/EventFormPage.jsx"));
const EventManagementPage = lazy(() => import("./pages/events/EventManagementPage.jsx"));
const PublicEventPage = lazy(() => import("./pages/public/PublicEventPage.jsx"));
const PublicRegistrationPage = lazy(() => import("./pages/public/PublicRegistrationPage.jsx"));
const RegistrationConfirmationPage = lazy(() => import("./pages/public/RegistrationConfirmationPage.jsx"));

const queryClient = new QueryClient({
  defaultOptions: {
    queries: { staleTime: 30_000, refetchOnWindowFocus: false, retry: 1 },
  },
});

function RootRedirect() {
  const { user, isPending } = useAuth();
  if (isPending) return <LoadingState label="Loading EventFlow..." />;
  return <Navigate to={user ? "/dashboard" : "/login"} replace />;
}

function AuthOnlyRoute() {
  const { user, isPending } = useAuth();
  const location = useLocation();
  if (isPending) return <LoadingState label="Checking your session..." />;
  if (user) return <Navigate to="/dashboard" replace />;
  return <Outlet key={location.pathname} />;
}

function NotFoundPage() {
  return <main className="not-found"><span className="eyebrow">404</span><h1>Page not found</h1><p>The page you’re looking for doesn’t exist.</p><a className="button button--primary button--md" href="/">Go to EventFlow</a></main>;
}

export default function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <AuthProvider>
        <BrowserRouter>
          <Suspense fallback={<LoadingState label="Loading EventFlow..." />}>
          <Routes>
            <Route element={<AuthOnlyRoute />}>
              <Route element={<AuthLayout />}>
                <Route path="/login" element={<LoginPage />} />
                <Route path="/register" element={<RegistrationPage />} />
              </Route>
            </Route>
            <Route element={<ProtectedRoute />}>
              <Route element={<DashboardLayout />}>
                <Route path="/dashboard" element={<DashboardPage />} />
                <Route path="/events" element={<EventsPage />} />
                <Route path="/events/new" element={<EventFormPage />} />
                <Route path="/events/:eventId/edit" element={<EventFormPage />} />
                <Route path="/events/:eventId" element={<EventManagementPage />} />
              </Route>
            </Route>
            <Route path="/event/:slug" element={<PublicEventPage />} />
            <Route path="/event/:slug/register" element={<PublicRegistrationPage />} />
            <Route path="/registration-confirmation" element={<RegistrationConfirmationPage />} />
            <Route path="/" element={<RootRedirect />} />
            <Route path="*" element={<NotFoundPage />} />
          </Routes>
          </Suspense>
          <Toaster position="top-right" toastOptions={{ duration: 3500 }} />
        </BrowserRouter>
      </AuthProvider>
    </QueryClientProvider>
  );
}

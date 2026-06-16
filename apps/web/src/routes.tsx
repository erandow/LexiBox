import { createBrowserRouter, Navigate, Outlet } from "react-router-dom";
import { AppShell } from "./components/AppShell";
import { LoginPage } from "./features/auth/LoginPage";
import { SignupPage } from "./features/auth/SignupPage";
import { useMe } from "./features/auth/useAuth";
import { SearchPage } from "./features/dictionary/SearchPage";

/**
 * Gate for protected routes: while the session check is in flight show a minimal
 * loading state; if there is no session, send the user to log in; otherwise render
 * the app inside the shell (identity + logout).
 */
function ProtectedLayout() {
  const me = useMe();

  if (me.isPending) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-slate-900 text-slate-400">
        Loading…
      </main>
    );
  }
  if (me.isError) {
    return <Navigate to="/login" replace />;
  }
  return (
    <AppShell>
      <Outlet />
    </AppShell>
  );
}

export const router = createBrowserRouter([
  { path: "/login", element: <LoginPage /> },
  { path: "/signup", element: <SignupPage /> },
  {
    element: <ProtectedLayout />,
    children: [{ path: "/", element: <SearchPage /> }],
  },
]);

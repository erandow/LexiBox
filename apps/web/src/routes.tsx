import { createBrowserRouter, Navigate, Outlet } from "react-router-dom";
import { LoginPage } from "./features/auth/LoginPage";
import { SignupPage } from "./features/auth/SignupPage";
import { useMe } from "./features/auth/useAuth";
import { HomePage } from "./pages/HomePage";

/**
 * Gate for protected routes: while the session check is in flight show a minimal
 * loading state; if there is no session, send the user to sign up; otherwise render
 * the protected page. (Login lands here in the US2 slice.)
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
  return <Outlet />;
}

export const router = createBrowserRouter([
  { path: "/login", element: <LoginPage /> },
  { path: "/signup", element: <SignupPage /> },
  {
    element: <ProtectedLayout />,
    children: [{ path: "/", element: <HomePage /> }],
  },
]);

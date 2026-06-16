import type { ReactNode } from "react";
import { useNavigate } from "react-router-dom";
import { useLogout, useMe } from "../features/auth/useAuth";

export function AppShell({ children }: { children: ReactNode }) {
  const me = useMe();
  const logout = useLogout();
  const navigate = useNavigate();

  function handleLogout() {
    logout.mutate(undefined, { onSuccess: () => void navigate("/login") });
  }

  return (
    <div className="min-h-screen bg-slate-900 text-slate-100">
      <header className="flex items-center justify-between border-b border-slate-800 px-6 py-3">
        <span className="text-lg font-bold tracking-tight">LexiBox</span>
        <div className="flex items-center gap-3 text-sm">
          {me.data ? <span className="text-slate-400">{me.data.user.email}</span> : null}
          <button
            type="button"
            onClick={handleLogout}
            disabled={logout.isPending}
            className="rounded-md border border-slate-600 px-3 py-1 font-medium text-slate-200 transition hover:bg-slate-800 focus:outline-none focus:ring-2 focus:ring-sky-300 disabled:opacity-60"
          >
            {logout.isPending ? "Signing out…" : "Log out"}
          </button>
        </div>
      </header>
      <main className="mx-auto max-w-2xl p-6">{children}</main>
    </div>
  );
}

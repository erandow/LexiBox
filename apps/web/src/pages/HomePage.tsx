import { useNavigate } from "react-router-dom";
import { useLogout, useMe } from "../features/auth/useAuth";

export function HomePage() {
  const me = useMe();
  const logout = useLogout();
  const navigate = useNavigate();

  function handleLogout() {
    logout.mutate(undefined, { onSuccess: () => void navigate("/login") });
  }

  return (
    <main className="flex min-h-screen flex-col items-center justify-center gap-4 bg-slate-900 p-8 text-slate-100">
      <h1 className="text-4xl font-bold tracking-tight">LexiBox</h1>
      <p className="text-slate-400">Your vocabulary, ready to grow.</p>
      {me.data ? (
        <p className="text-sm text-slate-500">
          Signed in as <span className="font-mono text-sky-400">{me.data.user.email}</span>
        </p>
      ) : null}
      <button
        type="button"
        onClick={handleLogout}
        disabled={logout.isPending}
        className="rounded-md border border-slate-600 px-4 py-2 text-sm font-medium text-slate-200 transition hover:bg-slate-800 focus:outline-none focus:ring-2 focus:ring-sky-300 disabled:opacity-60"
      >
        {logout.isPending ? "Signing out…" : "Log out"}
      </button>
    </main>
  );
}

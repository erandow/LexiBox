import { useMe } from "../features/auth/useAuth";

export function HomePage() {
  const me = useMe();

  return (
    <main className="flex min-h-screen flex-col items-center justify-center gap-4 bg-slate-900 p-8 text-slate-100">
      <h1 className="text-4xl font-bold tracking-tight">LexiBox</h1>
      <p className="text-slate-400">Your vocabulary, ready to grow.</p>
      {me.data ? (
        <p className="text-sm text-slate-500">
          Signed in as <span className="font-mono text-sky-400">{me.data.user.email}</span>
        </p>
      ) : null}
    </main>
  );
}

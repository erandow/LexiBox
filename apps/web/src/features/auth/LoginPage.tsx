import { useState } from "react";
import type { FormEvent } from "react";
import { Link, useNavigate } from "react-router-dom";
import { AuthApiError } from "./auth.api";
import { useLogin } from "./useAuth";

export function LoginPage() {
  const navigate = useNavigate();
  const login = useLogin();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    login.mutate({ email, password }, { onSuccess: () => void navigate("/") });
  }

  const errorMessage =
    login.error instanceof AuthApiError
      ? login.error.message
      : login.error
        ? "Something went wrong. Please try again."
        : null;

  return (
    <main className="flex min-h-screen items-center justify-center bg-slate-900 p-6 text-slate-100">
      <form
        onSubmit={handleSubmit}
        className="w-full max-w-sm space-y-5 rounded-xl bg-slate-800 p-8 shadow-lg"
        noValidate
      >
        <div className="space-y-1">
          <h1 className="text-2xl font-bold">Welcome back</h1>
          <p className="text-sm text-slate-400">Sign in to keep learning.</p>
        </div>

        <div className="space-y-1">
          <label htmlFor="email" className="block text-sm font-medium">
            Email
          </label>
          <input
            id="email"
            name="email"
            type="email"
            autoComplete="email"
            required
            value={email}
            onChange={(event) => setEmail(event.target.value)}
            className="w-full rounded-md border border-slate-600 bg-slate-900 px-3 py-2 text-slate-100 focus:border-sky-400 focus:outline-none focus:ring-2 focus:ring-sky-400"
          />
        </div>

        <div className="space-y-1">
          <label htmlFor="password" className="block text-sm font-medium">
            Password
          </label>
          <input
            id="password"
            name="password"
            type="password"
            autoComplete="current-password"
            required
            value={password}
            onChange={(event) => setPassword(event.target.value)}
            aria-describedby={errorMessage ? "login-error" : undefined}
            className="w-full rounded-md border border-slate-600 bg-slate-900 px-3 py-2 text-slate-100 focus:border-sky-400 focus:outline-none focus:ring-2 focus:ring-sky-400"
          />
        </div>

        {errorMessage ? (
          <p id="login-error" role="alert" className="text-sm text-red-400">
            {errorMessage}
          </p>
        ) : null}

        <button
          type="submit"
          disabled={login.isPending}
          className="w-full rounded-md bg-sky-500 px-4 py-2 font-medium text-white transition hover:bg-sky-400 focus:outline-none focus:ring-2 focus:ring-sky-300 disabled:opacity-60"
        >
          {login.isPending ? "Signing in…" : "Sign in"}
        </button>

        <p className="text-center text-sm text-slate-400">
          New to LexiBox?{" "}
          <Link to="/signup" className="font-medium text-sky-400 hover:underline">
            Create an account
          </Link>
        </p>
      </form>
    </main>
  );
}

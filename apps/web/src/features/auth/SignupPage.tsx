import { useState } from "react";
import type { FormEvent } from "react";
import { Link, useNavigate } from "react-router-dom";
import { AuthApiError } from "./auth.api";
import { useSignup } from "./useAuth";

export function SignupPage() {
  const navigate = useNavigate();
  const signup = useSignup();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    signup.mutate({ email, password }, { onSuccess: () => void navigate("/") });
  }

  const errorMessage =
    signup.error instanceof AuthApiError
      ? signup.error.message
      : signup.error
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
          <h1 className="text-2xl font-bold">Create your LexiBox account</h1>
          <p className="text-sm text-slate-400">Start building your vocabulary.</p>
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
            autoComplete="new-password"
            required
            minLength={8}
            value={password}
            onChange={(event) => setPassword(event.target.value)}
            aria-describedby={errorMessage ? "signup-error" : undefined}
            className="w-full rounded-md border border-slate-600 bg-slate-900 px-3 py-2 text-slate-100 focus:border-sky-400 focus:outline-none focus:ring-2 focus:ring-sky-400"
          />
          <p className="text-xs text-slate-500">At least 8 characters.</p>
        </div>

        {errorMessage ? (
          <p id="signup-error" role="alert" className="text-sm text-red-400">
            {errorMessage}
          </p>
        ) : null}

        <button
          type="submit"
          disabled={signup.isPending}
          className="w-full rounded-md bg-sky-500 px-4 py-2 font-medium text-white transition hover:bg-sky-400 focus:outline-none focus:ring-2 focus:ring-sky-300 disabled:opacity-60"
        >
          {signup.isPending ? "Creating account…" : "Sign up"}
        </button>

        <p className="text-center text-sm text-slate-400">
          Already have an account?{" "}
          <Link to="/login" className="font-medium text-sky-400 hover:underline">
            Sign in
          </Link>
        </p>
      </form>
    </main>
  );
}

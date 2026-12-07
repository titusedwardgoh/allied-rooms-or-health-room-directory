"use client";

import { Suspense, useState } from "react";
import { useSearchParams } from "next/navigation";
import { signInAdmin } from "@/app/admin/actions";

const INPUT_CLASS =
  "w-full rounded-xl border bg-stone-50/50 px-3.5 py-2.5 text-sm font-medium text-stone-900 placeholder-stone-400 outline-none transition focus:bg-white focus:ring-2 focus:ring-teal-900/10";

export default function AdminLoginPage() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [pending, setPending] = useState(false);

  async function onSubmit(event) {
    event.preventDefault();
    setError("");
    setPending(true);
    const result = await signInAdmin({ email, password });
    setPending(false);
    if (result?.error) setError(result.error);
  }

  const fieldError = Boolean(error);

  return (
    <main className="px-4 py-10">
      <form
        onSubmit={onSubmit}
        className="mx-auto mt-10 max-w-md rounded-2xl border border-stone-200 bg-white p-8 shadow-sm"
      >
        <p className="text-xs font-bold uppercase tracking-wider text-[#0f4c45]">
          Internal
        </p>
        <h1 className="mt-2 text-2xl font-semibold tracking-tight text-stone-900">
          Admin login
        </h1>
        <p className="mt-2 text-sm text-stone-600">
          Sign in to the AlliedRooms operations dashboard.
        </p>
        <Suspense fallback={null}>
          <IdleNotice />
        </Suspense>

        <label className="mt-6 block text-sm font-medium text-stone-700">
          Email
          <input
            type="email"
            name="email"
            autoComplete="email"
            value={email}
            onChange={(event) => setEmail(event.target.value)}
            className={`mt-1.5 ${INPUT_CLASS} ${
              fieldError
                ? "border-red-300 focus:border-red-400 focus:ring-red-200/80"
                : "border-stone-200 focus:border-teal-800"
            }`}
          />
        </label>

        <label className="mt-4 block text-sm font-medium text-stone-700">
          Password
          <input
            type="password"
            name="password"
            autoComplete="current-password"
            value={password}
            onChange={(event) => setPassword(event.target.value)}
            className={`mt-1.5 ${INPUT_CLASS} ${
              fieldError
                ? "border-red-300 focus:border-red-400 focus:ring-red-200/80"
                : "border-stone-200 focus:border-teal-800"
            }`}
          />
        </label>

        {error ? (
          <p className="mt-3 text-sm font-medium text-red-700" role="alert">
            {error}
          </p>
        ) : null}

        <button
          type="submit"
          disabled={pending}
          className="mt-6 w-full cursor-pointer rounded-xl bg-[#0f4c45] px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-[#0c3d38] disabled:cursor-not-allowed disabled:opacity-60"
        >
          {pending ? "Signing in…" : "Sign in"}
        </button>
      </form>
    </main>
  );
}

function IdleNotice() {
  const searchParams = useSearchParams();
  if (searchParams.get("idle") !== "1") return null;
  return (
    <p className="mt-3 text-sm font-medium text-stone-700" role="status">
      You were signed out after 30 minutes of inactivity.
    </p>
  );
}

"use client";

import { FormEvent, useState } from "react";
import { useRouter } from "next/navigation";

export default function LoginForm() {
  const router = useRouter();
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [pending, setPending] = useState(false);

  async function submit(event: FormEvent) {
    event.preventDefault();
    setPending(true);
    setError("");
    const response = await fetch("/api/auth", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ password }),
    });
    setPending(false);
    if (!response.ok) {
      setError("Incorrect password.");
      return;
    }
    router.refresh();
  }

  return (
    <main className="grid min-h-dvh place-items-center px-4">
      <form onSubmit={submit} className="panel w-full max-w-sm p-5">
        <p className="text-sm font-semibold text-teal-800">SYP3</p>
        <h1 className="mt-1 text-lg font-semibold sm:text-xl">Client workspace</h1>
        <p className="mt-2 text-sm text-zinc-600">Enter the website password to continue.</p>
        <label className="mt-5 block text-sm font-medium" htmlFor="password">Password</label>
        <input id="password" type="password" autoComplete="current-password" value={password}
          onChange={(event) => setPassword(event.target.value)} required
          className="mt-1 h-12 w-full rounded-xl border border-zinc-300 px-3" />
        {error && <p className="mt-3 text-sm text-red-700" role="alert">{error}</p>}
        <button className="mt-5 h-12 w-full rounded-xl bg-teal-800 font-semibold text-white" disabled={pending}>
          {pending ? "Checking…" : "Open workspace"}
        </button>
      </form>
    </main>
  );
}

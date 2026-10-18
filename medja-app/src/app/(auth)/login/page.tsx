"use client";

import { useState } from "react";

async function post(path: string, body: unknown): Promise<string | null> {
  try {
    const res = await fetch(path, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify(body),
    });
    if (res.ok) return null;
    const data = await res.json().catch(() => ({}));
    return data.error ?? "Something went wrong. Try again.";
  } catch {
    return "Can't reach Medja. Check your connection and try again.";
  }
}

export default function LoginPage() {
  const [email, setEmail] = useState("");
  const [code, setCode] = useState("");
  const [sent, setSent] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  async function sendCode(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setError(null);
    const err = await post("/api/auth/request-code", { email });
    setLoading(false);
    if (err) setError(err);
    else setSent(true);
  }

  async function verify(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setError(null);
    const err = await post("/api/auth/verify-code", { email, code });
    if (err) {
      setLoading(false);
      setError(err);
      return;
    }
    // Owners without a company yet are sent on to onboarding from here.
    window.location.assign("/dashboard");
  }

  return (
    <main className="mx-auto flex min-h-dvh max-w-md flex-col justify-center gap-6 px-6">
      <div className="flex items-center gap-3">
        <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-primary font-display text-xl font-bold text-white">
          M
        </div>
        <span className="font-display text-2xl font-bold">Medja</span>
      </div>

      {sent ? (
        <form onSubmit={verify} className="card flex flex-col gap-4 p-6">
          <div>
            <h1 className="font-display text-lg font-semibold">Enter your code</h1>
            <p className="text-sm text-muted">
              We sent a 6-digit code to <b>{email}</b>.
            </p>
          </div>
          <label className="text-sm font-semibold">
            Code
            <input
              inputMode="numeric"
              autoComplete="one-time-code"
              maxLength={6}
              required
              autoFocus
              value={code}
              onChange={(e) => setCode(e.target.value.replace(/\D/g, ""))}
              placeholder="123456"
              className="mt-1 w-full rounded-xl border border-line px-4 py-3 text-center text-2xl tracking-[0.4em] outline-none focus:border-primary"
            />
          </label>
          {error && <p className="text-sm text-danger">{error}</p>}
          <button
            type="submit"
            disabled={loading || code.length !== 6}
            className="btn-primary w-full disabled:opacity-60"
          >
            {loading ? "Checking…" : "Sign in"}
          </button>
          <button
            type="button"
            onClick={() => {
              setSent(false);
              setCode("");
              setError(null);
            }}
            className="text-sm text-muted underline"
          >
            Use a different email
          </button>
        </form>
      ) : (
        <form onSubmit={sendCode} className="card flex flex-col gap-4 p-6">
          <div>
            <h1 className="font-display text-lg font-semibold">Sign in</h1>
            <p className="text-sm text-muted">
              Enter your email — we&apos;ll send a 6-digit code.
            </p>
          </div>
          <label className="text-sm font-semibold">
            Email
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="you@company.com"
              className="mt-1 w-full rounded-xl border border-line px-4 py-3 text-base outline-none focus:border-primary"
            />
          </label>
          {error && <p className="text-sm text-danger">{error}</p>}
          <button
            type="submit"
            disabled={loading}
            className="btn-primary w-full disabled:opacity-60"
          >
            {loading ? "Sending…" : "Send code"}
          </button>
        </form>
      )}
    </main>
  );
}

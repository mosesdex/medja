"use client";

import { useState } from "react";

type Result = { error: string; data?: undefined } | { error?: undefined; data: Record<string, unknown> };

async function post(path: string, body: unknown): Promise<Result> {
  try {
    const res = await fetch(path, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify(body),
    });
    const data = await res.json().catch(() => ({}));
    if (res.ok) return { data };
    return { error: data.error ?? "Something went wrong. Try again." };
  } catch {
    return { error: "Can't reach Medja. Check your connection and try again." };
  }
}

export default function LoginPage() {
  const [email, setEmail] = useState("");
  const [code, setCode] = useState("");
  // Secret ticket from request-code; only this browser can try codes with it.
  const [challenge, setChallenge] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const sent = challenge !== null;

  async function sendCode(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setError(null);
    const r = await post("/api/auth/request-code", { email });
    setLoading(false);
    if (r.data) setChallenge(String(r.data.challenge));
    else setError(r.error);
  }

  async function verify(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setError(null);
    const { error: err } = await post("/api/auth/verify-code", { email, challenge, code });
    if (err) {
      setLoading(false);
      setError(err);
      return;
    }
    // Owners without a company yet are sent on to onboarding from here.
    window.location.assign("/dashboard");
  }

  return (
    <main className="mx-auto flex min-h-dvh w-full max-w-md flex-col justify-center gap-6 px-4 py-10 sm:px-6">
      <div className="flex items-center gap-3">
        <div
          aria-hidden="true"
          className="flex h-11 w-11 items-center justify-center rounded-xl bg-primary text-xl font-extrabold text-white"
        >
          M
        </div>
        <span className="text-2xl font-extrabold">Medja</span>
      </div>

      {sent ? (
        <form onSubmit={verify} className="card flex flex-col gap-4 p-6">
          <div>
            <h1 className="text-2xl font-extrabold">Enter your code</h1>
            <p className="mt-1 text-[15px] text-muted">
              We sent a 6-digit code to <span className="break-words font-semibold text-ink">{email}</span>.
            </p>
          </div>
          <div>
            <label htmlFor="login-code" className="label">6-digit code</label>
            <input
              id="login-code"
              name="code"
              type="text"
              inputMode="numeric"
              pattern="[0-9]*"
              autoComplete="one-time-code"
              maxLength={6}
              required
              autoFocus
              value={code}
              onChange={(e) => setCode(e.target.value.replace(/\D/g, ""))}
              aria-invalid={error ? true : undefined}
              aria-describedby={error ? "login-code-hint login-error" : "login-code-hint"}
              className="field money text-center text-2xl font-bold tracking-[0.4em]"
            />
            <p id="login-code-hint" className="hint">Check your inbox and spam folder.</p>
          </div>
          {error && (
            <p id="login-error" role="alert" className="text-[15px] font-semibold text-danger">
              {error}
            </p>
          )}
          <button
            type="submit"
            disabled={loading || code.length !== 6}
            aria-busy={loading || undefined}
            className="btn-primary w-full disabled:opacity-60"
          >
            {loading ? "Checking…" : "Sign in"}
          </button>
          <button
            type="button"
            onClick={() => {
              setChallenge(null);
              setCode("");
              setError(null);
            }}
            className="btn-outline w-full"
          >
            Use a different email
          </button>
        </form>
      ) : (
        <form onSubmit={sendCode} className="card flex flex-col gap-4 p-6">
          <div>
            <h1 className="text-2xl font-extrabold">Sign in</h1>
            <p className="mt-1 text-[15px] text-muted">
              Enter your email and we&apos;ll send you a 6-digit code. No password needed.
            </p>
          </div>
          <div>
            <label htmlFor="login-email" className="label">Email</label>
            <input
              id="login-email"
              name="email"
              type="email"
              inputMode="email"
              autoComplete="email"
              autoCapitalize="none"
              spellCheck={false}
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="you@company.com"
              aria-invalid={error ? true : undefined}
              aria-describedby={error ? "login-error" : undefined}
              className="field"
            />
          </div>
          {error && (
            <p id="login-error" role="alert" className="text-[15px] font-semibold text-danger">
              {error}
            </p>
          )}
          <button
            type="submit"
            disabled={loading}
            aria-busy={loading || undefined}
            className="btn-primary w-full disabled:opacity-60"
          >
            {loading ? "Sending…" : "Send code"}
          </button>
        </form>
      )}
    </main>
  );
}

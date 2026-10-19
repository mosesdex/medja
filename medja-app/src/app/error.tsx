"use client";

import Link from "next/link";
import { useEffect } from "react";

/** Any unexpected failure: plain explanation, Try again, and a way home. */
export default function AppError({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  useEffect(() => {
    console.error(error);
  }, [error]);

  const offline = /fetch|network|ECONN|timed out/i.test(error.message);

  return (
    <main className="mx-auto flex min-h-dvh max-w-md flex-col justify-center px-6 py-12">
      <div className="card p-8 text-center" role="alert">
        <div className="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-full bg-danger-soft text-xl font-extrabold text-danger">!</div>
        <h1 className="text-xl font-extrabold">Something went wrong</h1>
        <p className="mt-2 text-[15px] text-muted">
          {offline
            ? "Medja couldn't reach the server. Check your connection and try again."
            : error.message && error.message.length < 160
              ? error.message
              : "This page didn't load. Try again, and if it keeps happening, go back home."}
        </p>
        <div className="mt-6 flex flex-col gap-2">
          <button type="button" onClick={reset} className="btn-primary">Try again</button>
          <Link href="/" className="btn-outline">Go home</Link>
        </div>
      </div>
    </main>
  );
}

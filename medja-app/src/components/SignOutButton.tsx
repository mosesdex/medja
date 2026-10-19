"use client";

import { useState } from "react";
import { IconOut } from "@/components/icons";

/** Ends the Medja session (clears the httpOnly cookie) after a confirmation. */
export function SignOutButton({ className, compact }: { className?: string; compact?: boolean }) {
  const [busy, setBusy] = useState(false);

  async function signOut() {
    if (!window.confirm("Sign out of Medja? You'll need a new code from your email to sign back in.")) return;
    setBusy(true);
    try {
      await fetch("/api/auth/session", { method: "DELETE" });
    } finally {
      window.location.assign("/login");
    }
  }

  return (
    <button
      type="button"
      onClick={signOut}
      disabled={busy}
      className={className ?? "flex min-h-[44px] w-full items-center gap-3 rounded-xl px-3 text-sm font-semibold text-danger hover:bg-danger-soft disabled:opacity-50"}
    >
      <IconOut />
      {compact ? null : <span>{busy ? "Signing out…" : "Sign out"}</span>}
    </button>
  );
}

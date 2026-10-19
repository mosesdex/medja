"use client";

import { useFormStatus } from "react-dom";

/**
 * Form submit with a pending state: disabled while the server action runs, so
 * a slow network can't double-submit. Pass `confirm` to ask before submitting
 * actions that are hard to undo.
 */
export function SubmitButton({
  children,
  pendingLabel = "Saving…",
  className = "btn-primary",
  confirm,
  name,
  value,
}: {
  children: React.ReactNode;
  pendingLabel?: string;
  className?: string;
  confirm?: string;
  name?: string;
  value?: string;
}) {
  const { pending } = useFormStatus();
  return (
    <button
      type="submit"
      name={name}
      value={value}
      disabled={pending}
      aria-busy={pending || undefined}
      onClick={confirm ? (e) => { if (!window.confirm(confirm)) e.preventDefault(); } : undefined}
      className={`${className} disabled:cursor-wait disabled:opacity-60`}
    >
      {pending ? pendingLabel : children}
    </button>
  );
}

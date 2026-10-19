"use client";

import { useTransition } from "react";
import { deleteExpense } from "./actions";

export function DeleteExpense({ id }: { id: string }) {
  const [pending, start] = useTransition();
  return (
    <button
      onClick={() => {
        if (window.confirm("Remove this expense? This can't be undone.")) start(() => deleteExpense(id));
      }}
      disabled={pending}
      aria-label="Delete expense"
      className="btn-danger btn-sm disabled:opacity-50"
    >
      {pending ? "Removing…" : "Remove"}
    </button>
  );
}

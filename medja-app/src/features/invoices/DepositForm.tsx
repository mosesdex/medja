"use client";

import { useState, useTransition } from "react";
import { recordDeposit } from "./actions";

export function DepositForm({ invoiceId }: { invoiceId: string }) {
  const [amount, setAmount] = useState("");
  const [pending, start] = useTransition();
  const [open, setOpen] = useState(false);

  if (!open) {
    return (
      <button onClick={() => setOpen(true)} className="btn-outline w-full">
        Record deposit / part-payment
      </button>
    );
  }

  return (
    <form
      className="card p-3"
      onSubmit={(e) => {
        e.preventDefault();
        const n = Number(amount);
        if (n > 0) start(() => recordDeposit(invoiceId, n).then(() => setOpen(false)));
      }}
    >
      <label htmlFor={`dep-${invoiceId}`} className="label">Amount received (₦)</label>
      <div className="flex gap-2">
      <input
        id={`dep-${invoiceId}`}
        autoFocus
        required
        inputMode="numeric"
        type="number"
        min="0"
        step="500"
        value={amount}
        onChange={(e) => setAmount(e.target.value)}
        placeholder="20000"
        className="field money flex-1"
      />
      <button type="submit" disabled={pending} aria-busy={pending || undefined} className="btn-primary disabled:cursor-wait">
        {pending ? "Saving…" : "Record"}
      </button>
      </div>
      <button type="button" onClick={() => setOpen(false)} className="mt-2 text-sm font-semibold text-muted hover:text-ink">
        Cancel
      </button>
    </form>
  );
}

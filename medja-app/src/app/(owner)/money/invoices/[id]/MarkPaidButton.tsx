"use client";

import { useTransition } from "react";
import { markInvoicePaid } from "@/features/invoices/actions";

export function MarkPaidButton({ invoiceId }: { invoiceId: string }) {
  const [pending, start] = useTransition();
  return (
    <button
      onClick={() => {
        if (window.confirm("Mark this invoice as fully paid? Use this when the client paid outside Medja.")) start(() => markInvoicePaid(invoiceId));
      }}
      disabled={pending}
      aria-busy={pending || undefined}
      className="btn-green flex-1 disabled:cursor-wait"
    >
      {pending ? "Saving…" : "Mark as paid"}
    </button>
  );
}

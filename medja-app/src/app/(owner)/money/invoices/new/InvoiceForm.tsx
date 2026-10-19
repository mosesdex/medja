"use client";

import { useState } from "react";
import { createInvoice } from "@/features/invoices/actions";
import { formatNaira, toKobo, applyVat } from "@/lib/money";
import { LineItemsEditor, lineTotalKobo, type Line } from "@/components/LineItemsEditor";
import { SubmitButton } from "@/components/SubmitButton";

interface Client {
  id: string;
  name: string;
}

export function InvoiceForm({
  clients,
  jobId,
  defaultClientId,
}: {
  clients: Client[];
  jobId?: string;
  defaultClientId?: string;
}) {
  const [lines, setLines] = useState<Line[]>([{ label: "", amount: "" }]);
  const [vat, setVat] = useState(false);
  const [deposit, setDeposit] = useState("");

  const subtotal = lineTotalKobo(lines);
  const vatKobo = vat ? applyVat(subtotal).vat : 0;
  const total = subtotal + vatKobo;
  const balance = Math.max(0, total - toKobo(Number(deposit) || 0));

  return (
    <form action={createInvoice} className="card flex flex-col gap-5 p-4 sm:p-5">
      {jobId && <input type="hidden" name="job_id" value={jobId} />}
      <div>
        <label htmlFor="inv-client" className="label">Client</label>
        <select id="inv-client" name="client_id" required defaultValue={defaultClientId} className="field">
          {clients.map((c) => (
            <option key={c.id} value={c.id}>{c.name}</option>
          ))}
        </select>
      </div>

      <LineItemsEditor lines={lines} onChange={setLines} placeholder="e.g. Deep clean, 4-bed duplex" />

      <label className="flex min-h-[44px] cursor-pointer items-center gap-3 text-[15px] font-semibold">
        <input type="checkbox" name="vat" checked={vat} onChange={(e) => setVat(e.target.checked)} className="h-5 w-5 accent-primary" />
        Add 7.5% VAT
      </label>

      <div>
        <label htmlFor="inv-deposit" className="label">Deposit already paid (₦)</label>
        <input
          id="inv-deposit"
          name="deposit_naira"
          type="number"
          inputMode="numeric"
          min="0"
          step="500"
          placeholder="0"
          value={deposit}
          onChange={(e) => setDeposit(e.target.value)}
          aria-describedby="inv-deposit-hint"
          className="field money"
        />
        <p id="inv-deposit-hint" className="hint">Taken off the balance the client still owes.</p>
      </div>

      <dl className="rounded-xl bg-muted-bg p-4 text-[15px]" aria-live="polite">
        <Row k="Subtotal" v={formatNaira(subtotal)} />
        {vat && <Row k="VAT (7.5%)" v={formatNaira(vatKobo)} />}
        <Row k="Total" v={formatNaira(total)} />
        <Row k="Balance due" v={formatNaira(balance)} strong />
      </dl>

      <SubmitButton className="btn-primary w-full" pendingLabel="Creating invoice…">Create invoice</SubmitButton>
    </form>
  );
}

function Row({ k, v, strong }: { k: string; v: string; strong?: boolean }) {
  return (
    <div className={`flex justify-between py-1 ${strong ? "mt-1 border-t border-line pt-2 text-lg font-extrabold" : ""}`}>
      <dt className={strong ? "" : "text-slate-600"}>{k}</dt>
      <dd className="money">{v}</dd>
    </div>
  );
}

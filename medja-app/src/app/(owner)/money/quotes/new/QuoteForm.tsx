"use client";

import { useState } from "react";
import { createQuote } from "@/features/quotes/actions";
import { formatNaira } from "@/lib/money";
import { LineItemsEditor, lineTotalKobo, type Line } from "@/components/LineItemsEditor";
import { SubmitButton } from "@/components/SubmitButton";

interface Client {
  id: string;
  name: string;
}
interface Template {
  label: string;
  floor_kobo: number;
}

export function QuoteForm({
  clients,
  templates,
}: {
  clients: Client[];
  templates: Template[];
}) {
  const [lines, setLines] = useState<Line[]>([{ label: "", amount: "" }]);
  const total = lineTotalKobo(lines);

  function addTemplate(t: Template) {
    setLines((prev) => [
      ...prev.filter((l) => l.label || l.amount),
      { label: t.label, amount: t.floor_kobo > 0 ? String(t.floor_kobo / 100) : "" },
    ]);
  }

  return (
    <form action={createQuote} className="card flex flex-col gap-5 p-4 sm:p-5">
      <div>
        <label htmlFor="q-client" className="label">Client</label>
        <select id="q-client" name="client_id" required className="field">
          {clients.map((c) => (
            <option key={c.id} value={c.id}>{c.name}</option>
          ))}
        </select>
      </div>

      {templates.length > 0 && (
        <div>
          <div className="label" id="q-templates">Quick add</div>
          <div className="flex flex-wrap gap-2" role="group" aria-labelledby="q-templates">
            {templates.map((t) => (
              <button
                key={t.label}
                type="button"
                onClick={() => addTemplate(t)}
                className="inline-flex min-h-[40px] items-center rounded-full bg-primary-soft px-3.5 text-sm font-semibold text-primary hover:bg-blue-100"
              >
                + {t.label}
                {t.floor_kobo > 0 ? ` · from ${formatNaira(t.floor_kobo)}` : ""}
              </button>
            ))}
          </div>
        </div>
      )}

      <LineItemsEditor lines={lines} onChange={setLines} />

      <div className="flex justify-between rounded-xl bg-muted-bg p-4 text-lg font-extrabold" aria-live="polite">
        <span>Total</span>
        <span className="money">{formatNaira(total)}</span>
      </div>

      <SubmitButton className="btn-primary w-full" pendingLabel="Creating quote…">Create quote</SubmitButton>
    </form>
  );
}

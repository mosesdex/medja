"use client";

import { toKobo } from "@/lib/money";

export type Line = { label: string; amount: string };

/** Same rule as the server actions: a line counts once it has a label and an amount. */
export function lineTotalKobo(lines: Line[]): number {
  return lines.reduce((s, l) => {
    const kobo = toKobo(Number(l.amount) || 0);
    return l.label && kobo > 0 ? s + kobo : s;
  }, 0);
}

/**
 * Editable invoice / quote lines. Posts `line_label` and `line_amount` pairs,
 * which createInvoice / createQuote read in order.
 */
export function LineItemsEditor({
  lines,
  onChange,
  placeholder = "Description",
}: {
  lines: Line[];
  onChange: (next: Line[]) => void;
  placeholder?: string;
}) {
  const set = (i: number, patch: Partial<Line>) =>
    onChange(lines.map((l, j) => (j === i ? { ...l, ...patch } : l)));

  return (
    <fieldset>
      <legend className="label">Lines</legend>
      <ol className="flex flex-col gap-2">
        {lines.map((l, i) => (
          <li key={i} className="flex items-start gap-2">
            <div className="min-w-0 flex-1">
              <label htmlFor={`line-${i}-label`} className="sr-only">Line {i + 1} description</label>
              <input
                id={`line-${i}-label`}
                name="line_label"
                placeholder={placeholder}
                value={l.label}
                onChange={(e) => set(i, { label: e.target.value })}
                className="field"
              />
            </div>
            <div className="w-28 shrink-0 sm:w-36">
              <label htmlFor={`line-${i}-amount`} className="sr-only">Line {i + 1} amount in naira</label>
              <input
                id={`line-${i}-amount`}
                name="line_amount"
                type="number"
                inputMode="numeric"
                min="0"
                step="500"
                placeholder="₦ amount"
                value={l.amount}
                onChange={(e) => set(i, { amount: e.target.value })}
                className="field money"
              />
            </div>
            {lines.length > 1 ? (
              <button
                type="button"
                onClick={() => onChange(lines.filter((_, j) => j !== i))}
                aria-label={`Remove line ${i + 1}${l.label ? `, ${l.label}` : ""}`}
                className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-xl text-muted hover:bg-danger-soft hover:text-danger"
              >
                <span aria-hidden="true" className="text-lg leading-none">✕</span>
              </button>
            ) : null}
          </li>
        ))}
      </ol>
      <button
        type="button"
        onClick={() => onChange([...lines, { label: "", amount: "" }])}
        className="btn-secondary btn-sm mt-2"
      >
        + Add line
      </button>
      <p className="hint">Lines without a description or amount are left off.</p>
    </fieldset>
  );
}

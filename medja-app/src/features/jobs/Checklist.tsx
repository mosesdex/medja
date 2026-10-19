"use client";

import { useState, useTransition } from "react";
import { toggleChecklistItem } from "./actions";

interface Item {
  id: string;
  label: string;
  done: boolean;
}

export function Checklist({ jobId, items }: { jobId: string; items: Item[] }) {
  const [state, setState] = useState(items);
  const [, startTransition] = useTransition();

  const done = state.filter((i) => i.done).length;
  const pct = state.length ? Math.round((done / state.length) * 100) : 0;

  function toggle(id: string) {
    const next = state.map((i) => (i.id === id ? { ...i, done: !i.done } : i));
    setState(next);
    const item = next.find((i) => i.id === id)!;
    startTransition(() => toggleChecklistItem(id, item.done, jobId));
  }

  return (
    <div className="card p-4">
      <div className="mb-2 flex items-center justify-between">
        <h2 className="text-[17px] font-extrabold">Checklist</h2>
        <span className="text-xs font-bold text-muted">
          {done}/{state.length} done
        </span>
      </div>
      <div className="mb-3 h-2 overflow-hidden rounded-full bg-muted-bg" role="progressbar" aria-label="Checklist progress" aria-valuenow={pct} aria-valuemin={0} aria-valuemax={100}>
        <div
          className="h-full rounded-full bg-accent transition-all"
          style={{ width: `${pct}%` }}
        />
      </div>
      {state.map((i) => (
        <button
          key={i.id}
          type="button"
          role="checkbox"
          aria-checked={i.done}
          onClick={() => toggle(i.id)}
          className="flex min-h-[48px] w-full items-center gap-3 border-b border-line py-3 text-left last:border-none"
        >
          <span
            className={`flex h-6 w-6 flex-none items-center justify-center rounded-lg border-2 text-white transition ${
              i.done ? "border-accent bg-accent" : "border-line"
            }`}
            aria-hidden="true"
          >
            {i.done && "✓"}
          </span>
          <span
            className={`flex-1 text-[15px] font-semibold ${
              i.done ? "text-muted line-through" : ""
            }`}
          >
            {i.label}
          </span>
        </button>
      ))}
    </div>
  );
}

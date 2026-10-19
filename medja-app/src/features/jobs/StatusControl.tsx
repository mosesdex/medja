"use client";

import { useTransition } from "react";
import { updateJobStatus } from "./actions";

const FLOW: Record<string, { next: string; label: string; confirm?: string } | null> = {
  booked: { next: "en_route", label: "Mark en route" },
  en_route: { next: "in_progress", label: "Mark started" },
  in_progress: {
    next: "done",
    label: "Mark done",
    confirm: "Mark this job as done? The client can then be invoiced.",
  },
  done: null,
  invoiced: null,
  paid: null,
};

export function StatusControl({
  jobId,
  status,
}: {
  jobId: string;
  status: string;
}) {
  const [pending, start] = useTransition();
  const step = FLOW[status];
  if (!step) return null;
  return (
    <button
      type="button"
      onClick={() => {
        if (step.confirm && !window.confirm(step.confirm)) return;
        start(() => updateJobStatus(jobId, step.next));
      }}
      disabled={pending}
      aria-busy={pending || undefined}
      className="btn-primary w-full disabled:cursor-wait disabled:opacity-60"
    >
      {pending ? "Saving…" : step.label}
    </button>
  );
}

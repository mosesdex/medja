"use client";

import { useTransition } from "react";
import { assignStaff, unassignStaff } from "./actions";

interface Staff {
  id: string;
  name: string;
}

export function AssignControl({
  jobId,
  allStaff,
  assignedIds,
}: {
  jobId: string;
  allStaff: Staff[];
  assignedIds: string[];
}) {
  const [pending, start] = useTransition();
  const assigned = allStaff.filter((s) => assignedIds.includes(s.id));
  const available = allStaff.filter((s) => !assignedIds.includes(s.id));

  return (
    <div className="card p-4">
      <h2 className="mb-2 text-[17px] font-extrabold">Team</h2>
      <div className="mb-2 flex flex-wrap gap-2">
        {assigned.length === 0 && (
          <span className="text-sm text-muted">No one assigned yet.</span>
        )}
        {assigned.map((s) => (
          <button
            key={s.id}
            disabled={pending}
            onClick={() => {
              if (window.confirm(`Remove ${s.name} from this job?`)) start(() => unassignStaff(jobId, s.id));
            }}
            aria-label={`Remove ${s.name} from this job`}
            className="inline-flex min-h-[36px] items-center gap-1.5 rounded-full bg-primary-soft px-3 text-sm font-semibold text-primary hover:bg-blue-100 disabled:opacity-50"
          >
            {s.name} <span aria-hidden="true">✕</span>
          </button>
        ))}
      </div>
      {available.length > 0 && (
        <select
          aria-label="Assign staff to this job"
          defaultValue=""
          disabled={pending}
          onChange={(e) => {
            if (e.target.value) start(() => assignStaff(jobId, e.target.value));
          }}
          className="field"
        >
          <option value="">+ Assign staff…</option>
          {available.map((s) => (
            <option key={s.id} value={s.id}>{s.name}</option>
          ))}
        </select>
      )}
    </div>
  );
}

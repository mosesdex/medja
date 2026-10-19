"use client";

import { useId, useState, useTransition } from "react";
import { editJob, deleteJob } from "./actions";
import { SubmitButton } from "@/components/SubmitButton";
import { IconChevron } from "@/components/icons";

/**
 * Reschedule a job / edit its notes, and cancel (delete) it.
 * `scheduledLocal` is the job's time pre-formatted for a datetime-local input.
 */
export function JobEditControls({
  jobId,
  scheduledLocal,
  notes,
}: {
  jobId: string;
  scheduledLocal: string;
  notes: string;
}) {
  const [open, setOpen] = useState(false);
  const [pending, start] = useTransition();
  const uid = useId();
  const panelId = `${uid}-panel`;
  const whenId = `${uid}-when`;
  const notesId = `${uid}-notes`;

  return (
    <div className="card p-4">
      <h2>
        <button
          type="button"
          onClick={() => setOpen((o) => !o)}
          aria-expanded={open}
          aria-controls={panelId}
          className="flex min-h-[44px] w-full items-center justify-between text-left text-[17px] font-extrabold"
        >
          Reschedule or edit notes
          <IconChevron
            className={`h-5 w-5 text-muted transition-transform duration-150 ${open ? "-rotate-90" : "rotate-90"}`}
          />
        </button>
      </h2>

      {open && (
        <form id={panelId} action={editJob} className="mt-3 flex flex-col gap-4">
          <input type="hidden" name="job_id" value={jobId} />
          <div>
            <label htmlFor={whenId} className="label">Date and time</label>
            <input
              id={whenId}
              name="scheduled_at"
              type="datetime-local"
              defaultValue={scheduledLocal}
              className="field"
            />
          </div>
          <div>
            <label htmlFor={notesId} className="label">
              Notes <span className="font-normal text-muted">(optional)</span>
            </label>
            <textarea id={notesId} name="notes" defaultValue={notes} rows={3} className="field" />
          </div>
          <SubmitButton className="btn-primary w-full" pendingLabel="Saving…">Save changes</SubmitButton>
        </form>
      )}

      <div className="mt-4 border-t border-line pt-4">
        <button
          type="button"
          onClick={() => {
            if (window.confirm("Cancel this job permanently? This can't be undone.")) {
              start(() => deleteJob(jobId));
            }
          }}
          disabled={pending}
          aria-busy={pending || undefined}
          className="btn-danger w-full disabled:cursor-wait disabled:opacity-60 sm:w-auto"
        >
          {pending ? "Cancelling…" : "Cancel job"}
        </button>
      </div>
    </div>
  );
}

"use client";

import { useState, useTransition } from "react";
import { checkEvent, completeJob } from "./actions";

type Coords = { lat: number; lng: number } | null;

/** Best-effort GPS: resolves null when unavailable or denied, never rejects. */
function locate(): Promise<Coords> {
  return new Promise((resolve) => {
    if (!("geolocation" in navigator)) return resolve(null);
    navigator.geolocation.getCurrentPosition(
      (pos) => resolve({ lat: pos.coords.latitude, lng: pos.coords.longitude }),
      () => resolve(null),
      { enableHighAccuracy: true, timeout: 8000 },
    );
  });
}

/**
 * The cleaner's one next step on a job, same flow as the phone app:
 * Check in (records time and GPS, job goes In progress), then Finish job
 * (records check-out for attendance, job goes Done).
 */
export function FieldActions({ jobId, status }: { jobId: string; status: string }) {
  const [stage, setStage] = useState<"booked" | "working" | "finished">(
    status === "booked" || status === "en_route" ? "booked" : status === "in_progress" ? "working" : "finished",
  );
  const [note, setNote] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [, start] = useTransition();

  async function run(fn: () => Promise<void>) {
    setBusy(true);
    setError(null);
    try {
      await fn();
    } catch (e) {
      setError(e instanceof Error ? e.message : "Something went wrong. Try again.");
    } finally {
      setBusy(false);
    }
  }

  const checkIn = () =>
    run(async () => {
      const coords = await locate();
      await checkEvent(jobId, "check_in", coords);
      start(() => setStage("working"));
      setNote(coords ? "Checked in. Location recorded." : "Checked in. Location wasn't available.");
    });

  const finish = () => {
    if (!window.confirm("Finish this job? This checks you out and marks the job done.")) return;
    run(async () => {
      await checkEvent(jobId, "check_out", await locate());
      await completeJob(jobId);
      start(() => setStage("finished"));
      setNote("Job finished. Well done.");
    });
  };

  return (
    <div className="flex flex-col gap-2">
      {stage === "booked" ? (
        <button onClick={checkIn} disabled={busy} aria-busy={busy || undefined} className="btn-primary w-full disabled:cursor-wait">
          {busy ? "Checking in…" : "Check in at site"}
        </button>
      ) : stage === "working" ? (
        <button onClick={finish} disabled={busy} aria-busy={busy || undefined} className="btn-primary w-full disabled:cursor-wait">
          {busy ? "Finishing…" : "Finish job and check out"}
        </button>
      ) : (
        <div className="rounded-xl bg-accent-soft px-4 py-3 text-center text-[15px] font-bold text-accent">
          Job finished
        </div>
      )}
      <p role="status" aria-live="polite" className={`text-center text-[13px] ${error ? "font-semibold text-danger" : "text-muted"}`}>
        {error ?? note ?? (stage === "working" ? "You're checked in. Tick the checklist and add photos as you go." : "")}
      </p>
    </div>
  );
}

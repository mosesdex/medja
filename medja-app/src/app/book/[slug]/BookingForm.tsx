"use client";

import { useState } from "react";
import { submitBooking } from "./actions";

export function BookingForm({ slug }: { slug: string }) {
  const [done, setDone] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);

  if (done) {
    return (
      <div className="card p-6 text-center" role="status">
        <h2 className="text-xl font-extrabold text-accent">Booking received</h2>
        <p className="mt-2 text-[15px] text-muted">
          Thank you. The cleaning company will confirm your appointment shortly on WhatsApp.
        </p>
      </div>
    );
  }

  return (
    <form
      onSubmit={async (e) => {
        e.preventDefault();
        setPending(true);
        setError(null);
        const res = await submitBooking(slug, new FormData(e.currentTarget));
        setPending(false);
        if (res.ok) setDone(true);
        else setError(res.error ?? "Something went wrong. Please try again.");
      }}
      className="card flex flex-col gap-4 p-5 sm:p-6"
      aria-describedby={error ? "booking-error" : undefined}
    >
      <div>
        <label htmlFor="bk-name" className="label">Your name</label>
        <input id="bk-name" name="name" required autoComplete="name" className="field" />
      </div>
      <div>
        <label htmlFor="bk-phone" className="label">Phone number (WhatsApp)</label>
        <input
          id="bk-phone"
          name="phone"
          type="tel"
          inputMode="tel"
          autoComplete="tel"
          required
          className="field"
          placeholder="0803 123 4567"
          aria-describedby="bk-phone-hint"
        />
        <p id="bk-phone-hint" className="hint">We&apos;ll send your confirmation here.</p>
      </div>
      <div>
        <label htmlFor="bk-type" className="label">Service</label>
        <select id="bk-type" name="type" className="field" defaultValue="residential">
          <option value="residential">Home / residential</option>
          <option value="commercial">Office / commercial</option>
          <option value="post_construction">Post-construction</option>
        </select>
      </div>
      <div>
        <label htmlFor="bk-when" className="label">Preferred date and time</label>
        <input id="bk-when" name="when" type="datetime-local" required className="field" />
      </div>
      <div>
        <label htmlFor="bk-note" className="label">
          Anything we should know? <span className="font-normal text-muted">(optional)</span>
        </label>
        <input
          id="bk-note"
          name="note"
          className="field"
          placeholder="Address, number of rooms…"
          aria-describedby="bk-note-hint"
        />
        <p id="bk-note-hint" className="hint">For example your address and how many rooms.</p>
      </div>
      {error && (
        <p id="booking-error" role="alert" className="text-[15px] font-semibold text-danger">
          {error}
        </p>
      )}
      <button
        type="submit"
        disabled={pending}
        aria-busy={pending || undefined}
        className="btn-primary min-h-[48px] w-full text-base disabled:cursor-wait disabled:opacity-60"
      >
        {pending ? "Sending…" : "Request booking"}
      </button>
    </form>
  );
}

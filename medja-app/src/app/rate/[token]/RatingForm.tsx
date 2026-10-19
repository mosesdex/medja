"use client";

import { useState } from "react";
import { submitRating } from "./actions";

const WORDS = ["", "Poor", "Fair", "Good", "Very good", "Excellent"];

export function RatingForm({ token }: { token: string }) {
  const [stars, setStars] = useState(0);
  const [comment, setComment] = useState("");
  const [done, setDone] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);

  if (done) {
    return (
      <div className="card p-6 text-center" role="status">
        <h2 className="text-xl font-extrabold text-accent">Thank you</h2>
        <p className="mt-2 text-[15px] text-muted">Your feedback helps us serve you better.</p>
      </div>
    );
  }

  async function submit() {
    if (stars < 1) {
      setError("Please choose a star rating.");
      return;
    }
    setPending(true);
    setError(null);
    const res = await submitRating(token, stars, comment);
    setPending(false);
    if (res.ok) setDone(true);
    else setError(res.error ?? "Something went wrong. Please try again.");
  }

  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        void submit();
      }}
      className="card flex flex-col gap-5 p-5 sm:p-6"
    >
      <fieldset className="text-center" aria-describedby={error ? "rating-error" : undefined}>
        <legend className="mx-auto mb-3 text-[17px] font-extrabold">How was your cleaning?</legend>
        <div className="flex justify-center gap-1">
          {[1, 2, 3, 4, 5].map((n) => (
            <label
              key={n}
              className="relative flex h-14 w-14 cursor-pointer items-center justify-center rounded-xl has-[:focus-visible]:outline has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-primary"
            >
              <input
                type="radio"
                name="stars"
                value={n}
                checked={stars === n}
                onChange={() => {
                  setStars(n);
                  setError(null);
                }}
                className="sr-only"
              />
              <span className="sr-only">{`${n} star${n > 1 ? "s" : ""}, ${WORDS[n]}`}</span>
              <svg
                viewBox="0 0 24 24"
                aria-hidden="true"
                strokeWidth={1.5}
                strokeLinejoin="round"
                className={`h-10 w-10 transition-colors duration-150 ${n <= stars ? "fill-amber stroke-amber" : "fill-transparent stroke-muted"}`}
              >
                <path d="M12 2.5l2.9 6.1 6.6.8-4.9 4.6 1.3 6.6L12 17.3l-5.9 3.3 1.3-6.6-4.9-4.6 6.6-.8z" />
              </svg>
            </label>
          ))}
        </div>
        <p className="mt-2 min-h-[20px] text-[15px] font-semibold text-ink" aria-live="polite">
          {stars ? WORDS[stars] : ""}
        </p>
      </fieldset>
      <div>
        <label htmlFor="rating-comment" className="label">
          Comments <span className="font-normal text-muted">(optional)</span>
        </label>
        <textarea
          id="rating-comment"
          value={comment}
          onChange={(e) => setComment(e.target.value)}
          placeholder="What went well, or what could be better?"
          rows={3}
          className="field"
        />
      </div>
      {error && (
        <p id="rating-error" role="alert" className="text-[15px] font-semibold text-danger">
          {error}
        </p>
      )}
      <button
        type="submit"
        disabled={pending}
        aria-busy={pending || undefined}
        className="btn-primary min-h-[48px] w-full text-base disabled:cursor-wait disabled:opacity-60"
      >
        {pending ? "Sending…" : "Submit rating"}
      </button>
    </form>
  );
}

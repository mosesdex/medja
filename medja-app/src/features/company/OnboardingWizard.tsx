"use client";

import { useState } from "react";
import { completeOnboarding } from "./actions";

const SERVICES = [
  { v: "residential", l: "Home / residential", d: "Apartments, duplexes, deep cleans" },
  { v: "commercial", l: "Office / commercial", d: "Offices, shops, daily contracts" },
  { v: "post_construction", l: "Post-construction", d: "New builds, site handover cleans" },
];

const TOTAL = 3;

const choice =
  "flex min-h-[60px] cursor-pointer items-start gap-3 rounded-xl border border-line p-3 transition-colors hover:border-primary has-[:checked]:border-primary has-[:checked]:bg-primary-soft";

export function OnboardingWizard() {
  const [step, setStep] = useState(1);
  const [name, setName] = useState("");
  const [owner, setOwner] = useState("");
  const [pending, setPending] = useState(false);

  const canNext =
    step === 1 ? owner.trim() !== "" && name.trim() !== "" : true;

  return (
    <div>
      <p className="mb-2 text-[13px] font-semibold text-muted" aria-live="polite">
        Step {step} of {TOTAL}
      </p>
      <div className="mb-6 flex items-center gap-2" aria-hidden="true">
        {Array.from({ length: TOTAL }, (_, i) => (
          <div
            key={i}
            className={`h-1.5 flex-1 rounded-full ${i < step ? "bg-primary" : "bg-muted-bg"}`}
          />
        ))}
      </div>

      <form action={completeOnboarding} onSubmit={() => setPending(true)}>
        {/* Step 1: keep all fields mounted so FormData always has them */}
        <div className={step === 1 ? "block" : "hidden"}>
          <h1 className="text-2xl font-extrabold">Welcome to Medja</h1>
          <p className="mt-1 text-[15px] text-muted">Let&apos;s set up your cleaning company. It takes a minute.</p>
          <div className="card mt-5 flex flex-col gap-4 p-5 sm:p-6">
            <div>
              <label htmlFor="ob-owner" className="label">Your name</label>
              <input
                id="ob-owner"
                name="owner_name"
                required
                autoComplete="name"
                value={owner}
                onChange={(e) => setOwner(e.target.value)}
                placeholder="e.g. Dex"
                className="field"
              />
            </div>
            <div>
              <label htmlFor="ob-company" className="label">Company name</label>
              <input
                id="ob-company"
                name="name"
                required
                autoComplete="organization"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="SparkleClean Services Ltd"
                className="field"
              />
            </div>
          </div>
        </div>

        {/* Step 2 */}
        <div className={step === 2 ? "block" : "hidden"}>
          <h1 className="text-2xl font-extrabold">What do you clean?</h1>
          <p className="mt-1 text-[15px] text-muted">Pick the services you offer. We&apos;ll tailor job checklists to each.</p>
          <div className="card mt-5 flex flex-col gap-4 p-5">
            <fieldset className="flex flex-col gap-3">
              <legend className="label">Services</legend>
              {SERVICES.map((s) => (
                <label key={s.v} className={choice}>
                  <input type="checkbox" name="service_types" value={s.v} defaultChecked className="mt-0.5 h-5 w-5 shrink-0 accent-primary" />
                  <span>
                    <span className="block text-[15px] font-bold">{s.l}</span>
                    <span className="block text-[13px] text-muted">{s.d}</span>
                  </span>
                </label>
              ))}
            </fieldset>
            <div>
              <label htmlFor="ob-city" className="label">
                City <span className="font-normal text-muted">(optional)</span>
              </label>
              <input id="ob-city" name="city" autoComplete="address-level2" placeholder="Lagos" className="field" />
            </div>
          </div>
        </div>

        {/* Step 3 */}
        <div className={step === 3 ? "block" : "hidden"}>
          <h1 className="text-2xl font-extrabold">You&apos;re all set, {owner || "there"}</h1>
          <p className="mt-1 text-[15px] text-muted">{name || "Your company"} is ready. How would you like to start?</p>
          <fieldset className="card mt-5 flex flex-col gap-3 p-5">
            <legend className="sr-only">How to start</legend>
            <label className={choice}>
              <input type="radio" name="seed" value="fresh" defaultChecked className="mt-0.5 h-5 w-5 shrink-0 accent-primary" />
              <span>
                <span className="block text-[15px] font-bold">Start fresh</span>
                <span className="block text-[13px] text-muted">An empty workspace. Add your real clients and staff.</span>
              </span>
            </label>
            <label className={choice}>
              <input type="radio" name="seed" value="sample" className="mt-0.5 h-5 w-5 shrink-0 accent-primary" />
              <span>
                <span className="block text-[15px] font-bold">Explore with sample data</span>
                <span className="block text-[13px] text-muted">Realistic Lagos clients, staff, jobs and an invoice to try things out.</span>
              </span>
            </label>
          </fieldset>
        </div>

        <div className="mt-6 flex gap-3">
          {step > 1 && (
            <button type="button" onClick={() => setStep((s) => s - 1)} className="btn-outline flex-1">
              Back
            </button>
          )}
          {/* Distinct keys: if React reused one <button> and flipped its type to
              "submit" mid-click, tapping Continue on step 2 would submit the form
              and skip step 3. */}
          {step < TOTAL ? (
            <button
              key="next"
              type="button"
              disabled={!canNext}
              onClick={() => setStep((s) => s + 1)}
              className="btn-primary flex-1 disabled:opacity-50"
            >
              Continue
            </button>
          ) : (
            <button
              key="submit"
              type="submit"
              disabled={pending}
              aria-busy={pending || undefined}
              className="btn-primary flex-1 disabled:cursor-wait disabled:opacity-60"
            >
              {pending ? "Setting up…" : "Enter Medja"}
            </button>
          )}
        </div>
        {step === 1 && !canNext ? (
          <p className="hint">Enter your name and company name to continue.</p>
        ) : null}
      </form>
    </div>
  );
}

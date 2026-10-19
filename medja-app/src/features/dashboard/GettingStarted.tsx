import Link from "next/link";
import { IconChevron } from "@/components/icons";

interface Step {
  done: boolean;
  label: string;
  href: string;
}

/** Onboarding checklist shown until the company has set itself up. */
export function GettingStarted({ steps }: { steps: Step[] }) {
  const remaining = steps.filter((s) => !s.done).length;
  if (remaining === 0) return null;

  return (
    <section className="card mb-6 p-4" aria-labelledby="getting-started-title">
      <div className="mb-2 flex items-baseline justify-between gap-3">
        <h2 id="getting-started-title" className="text-[17px] font-extrabold">Get set up</h2>
        <span className="text-[13px] font-semibold text-muted">
          {steps.length - remaining} of {steps.length} done
        </span>
      </div>
      <ul className="flex flex-col">
        {steps.map((s) => (
          <li key={s.label}>
            <Link
              href={s.href}
              className={`-mx-2 flex min-h-[48px] items-center gap-3 rounded-xl px-2 py-2 text-[15px] hover:bg-muted-bg ${
                s.done ? "text-muted" : "font-semibold"
              }`}
            >
              <span
                aria-hidden="true"
                className={`flex h-6 w-6 flex-none items-center justify-center rounded-full border-2 text-white ${
                  s.done ? "border-accent bg-accent" : "border-line"
                }`}
              >
                {s.done ? (
                  <svg viewBox="0 0 24 24" className="h-3.5 w-3.5" fill="none" stroke="currentColor" strokeWidth={3} strokeLinecap="round" strokeLinejoin="round">
                    <path d="m5 12 5 5 9-10" />
                  </svg>
                ) : null}
              </span>
              <span className={`min-w-0 flex-1 ${s.done ? "line-through" : ""}`}>
                {s.label}
                {s.done ? <span className="sr-only"> (done)</span> : null}
              </span>
              {!s.done ? <IconChevron className="h-4 w-4 flex-none text-muted" /> : null}
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}

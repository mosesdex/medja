import { createServerClient } from "@/lib/supabase/server";
import { requireRole } from "@/lib/auth";
import { setCompanySlug, updateCompanyProfile } from "@/features/company/actions";
import { SeedButton } from "@/features/company/SeedButton";
import { PLANS, isTrialExpired, type PlanTier } from "@/features/billing/plans";
import { formatNaira } from "@/lib/money";
import { PageHeader, SectionTitle } from "@/components/ui";
import { SubmitButton } from "@/components/SubmitButton";

export default async function SettingsPage() {
  // Settings change company-wide details and billing: owners only.
  const member = await requireRole("owner");
  const supabase = await createServerClient();
  const { data: company } = await supabase
    .from("companies")
    .select("name, city, slug, plan, trial_ends_on")
    .eq("id", member?.companyId ?? "")
    .maybeSingle();

  const c = company as {
    name: string;
    city: string | null;
    slug: string | null;
    plan: PlanTier;
    trial_ends_on: string | null;
  } | null;
  const plan = c?.plan ?? "trial";
  const expired = isTrialExpired(plan, c?.trial_ends_on ?? null, new Date());
  const appUrl = process.env.NEXT_PUBLIC_APP_URL ?? "";

  return (
    <div className="mx-auto max-w-3xl">
      <PageHeader title="Settings" subtitle="Company details, booking link and plan." />

      {expired && (
        <div role="status" className="card mb-4 border-amber/40 bg-amber-soft p-4 text-[15px] font-semibold text-amber">
          Your free trial has ended. Choose a plan to keep using Medja.
        </div>
      )}

      <form action={updateCompanyProfile} className="card p-4 sm:p-5">
        <h2 className="mb-3 text-[17px] font-extrabold">Company</h2>
        <label htmlFor="co-name" className="label">Name</label>
        <input id="co-name" name="name" defaultValue={c?.name ?? ""} className="field" autoComplete="organization" required />
        <label htmlFor="co-city" className="label mt-4">City</label>
        <input id="co-city" name="city" defaultValue={c?.city ?? ""} placeholder="Lagos" className="field" autoComplete="address-level2" />
        <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
          <span className="text-sm text-muted">
            Plan: <span className="font-semibold capitalize text-ink">{plan}</span>
            {plan === "trial" && c?.trial_ends_on
              ? ` · ends ${new Date(c.trial_ends_on).toLocaleDateString("en-NG", { day: "numeric", month: "long", year: "numeric" })}`
              : ""}
          </span>
          <SubmitButton>Save company</SubmitButton>
        </div>
      </form>

      <div className="card mt-4 p-4 sm:p-5">
        <h2 className="mb-1 text-[17px] font-extrabold">Public booking link</h2>
        <p className="mb-3 text-[15px] text-muted">
          Share it on WhatsApp status or Instagram. Clients book straight into Medja.
        </p>
        {c?.slug && (
          <div className="mb-3 break-all rounded-xl bg-muted-bg p-3 text-sm font-semibold text-primary">
            {appUrl || "https://your-domain"}/book/{c.slug}
          </div>
        )}
        <form action={setCompanySlug}>
          <label htmlFor="co-slug" className="label">Link name</label>
          <div className="flex flex-col gap-2 sm:flex-row">
            <div className="flex min-h-[44px] flex-1 items-center rounded-xl border border-line bg-white px-3.5 text-base text-muted focus-within:border-primary">
              /book/
              <input
                id="co-slug"
                name="slug"
                defaultValue={c?.slug ?? ""}
                placeholder="sparkleclean"
                aria-describedby="co-slug-hint"
                autoCapitalize="none"
                autoCorrect="off"
                className="w-full bg-transparent py-2.5 pl-0.5 text-ink outline-none"
              />
            </div>
            <SubmitButton>{c?.slug ? "Update link" : "Set link"}</SubmitButton>
          </div>
          <p id="co-slug-hint" className="hint">Lowercase letters, numbers and dashes.</p>
        </form>
      </div>

      <SectionTitle title="Plans" />
      <div className="grid gap-3 md:grid-cols-3">
        {(["starter", "growth", "pro"] as PlanTier[]).map((tier) => {
          const p = PLANS[tier];
          const current = plan === tier;
          return (
            <div key={tier} className={`card flex flex-col p-4 ${current ? "border-2 border-primary" : ""}`}>
              <div className="flex items-center justify-between">
                <div className="text-base font-bold">{p.name}</div>
                {current ? <span className="badge bg-primary-soft text-primary">Current</span> : null}
              </div>
              <div className="money my-1 text-2xl font-extrabold">
                {formatNaira(p.priceKobo)}
                <span className="text-sm font-semibold text-muted">/month</span>
              </div>
              <ul className="mt-2 flex flex-col gap-1.5 text-sm text-muted">
                {p.features.map((f) => (
                  <li key={f} className="flex gap-2"><span aria-hidden="true" className="text-accent">✓</span>{f}</li>
                ))}
              </ul>
            </div>
          );
        })}
      </div>
      <p className="hint mt-3">
        Online plan changes aren&apos;t available yet. To change plan, contact Medja support. Staff limits follow your plan.
      </p>

      <div className="card mt-6 p-4 sm:p-5">
        <h2 className="mb-1 text-[17px] font-extrabold">Try it with sample data</h2>
        <p className="mb-3 text-[15px] text-muted">
          Load sample Lagos clients, staff, jobs and an invoice to explore Medja. Only works on an empty company.
        </p>
        <SeedButton />
      </div>
    </div>
  );
}

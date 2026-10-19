import { createServerClient } from "@/lib/supabase/server";
import { addExpense } from "@/features/expenses/actions";
import { DeleteExpense } from "@/features/expenses/DeleteExpense";
import { EmptyState, Naira, PageHeader, labelFor } from "@/components/ui";
import { SubmitButton } from "@/components/SubmitButton";
import { formatNaira } from "@/lib/money";

export default async function ExpensesPage() {
  const supabase = await createServerClient();
  const { data: expenses } = await supabase
    .from("expenses")
    .select("id, category, note, amount_kobo, spent_on")
    .order("spent_on", { ascending: false })
    .limit(50);

  const total = (expenses ?? []).reduce((s, e) => s + e.amount_kobo, 0);
  const CATEGORY: Record<string, string> = { supplies: "Supplies", transport: "Transport", advance: "Staff advance", other: "Other" };

  return (
    <div className="mx-auto max-w-2xl">
      <PageHeader
        back={{ href: "/money", label: "Money" }}
        title="Expenses"
        subtitle={<>Last 50 · <span className="money font-semibold text-amber">{formatNaira(total)}</span></>}
      />

      <form action={addExpense} className="card mb-6 p-4">
        <h2 className="mb-3 text-[17px] font-extrabold">Add an expense</h2>
        <div className="grid gap-3 sm:grid-cols-2">
          <div>
            <label htmlFor="exp-cat" className="label">Category</label>
            <select id="exp-cat" name="category" className="field" defaultValue="supplies">
              <option value="supplies">Supplies</option>
              <option value="transport">Transport</option>
              <option value="advance">Staff advance</option>
              <option value="other">Other</option>
            </select>
          </div>
          <div>
            <label htmlFor="exp-amount" className="label">Amount (₦)</label>
            <input id="exp-amount" name="amount_naira" type="number" inputMode="numeric" min="0" step="500" placeholder="5000" className="field" required />
          </div>
        </div>
        <label htmlFor="exp-note" className="label mt-3">Note <span className="font-normal text-muted">(optional)</span></label>
        <input id="exp-note" name="note" placeholder="e.g. Bleach and mops" className="field" />
        <SubmitButton className="btn-primary mt-4 w-full" pendingLabel="Adding…">Add expense</SubmitButton>
      </form>

      {!expenses?.length ? (
        <EmptyState title="No expenses yet" hint="Record supplies, transport and staff advances to see true profit in Reports." />
      ) : (
        <ul className="list">
          {expenses.map((e) => (
            <li key={e.id} className="flex min-h-[60px] items-center gap-3 px-4 py-3">
              <div className="min-w-0 flex-1">
                <div className="font-bold">{CATEGORY[e.category] ?? labelFor(e.category)}</div>
                <div className="truncate text-[13px] text-muted">
                  {[e.note, new Date(e.spent_on).toLocaleDateString("en-NG", { day: "numeric", month: "short" })].filter(Boolean).join(" · ")}
                </div>
              </div>
              <span className="font-bold"><Naira kobo={e.amount_kobo} /></span>
              <DeleteExpense id={e.id as string} />
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

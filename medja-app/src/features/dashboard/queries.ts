import { createServerClient } from "@/lib/supabase/server";
import { outstandingKobo } from "@/features/invoices/balance";

export interface DashboardSummary {
  jobsToday: { id: string; when: string; client: string; type: string; status: string; valueKobo: number | null }[];
  collectedTodayKobo: number;
  outstandingKobo: number;
  overdueCount: number;
  newBookings: { id: string; client: string; when: string }[];
  monthlyRevenue: { label: string; kobo: number }[];
}

/** Start/end of today in the server's locale (WAT in production). */
function todayBounds() {
  const now = new Date();
  const start = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const end = new Date(start.getTime() + 24 * 60 * 60 * 1000);
  return { start, end };
}

export async function dashboardSummary(): Promise<DashboardSummary> {
  const supabase = await createServerClient();
  const { start, end } = todayBounds();

  const { data: jobs } = await supabase
    .from("jobs")
    .select("id, scheduled_at, type, status, value_kobo, clients(name)")
    .gte("scheduled_at", start.toISOString())
    .lt("scheduled_at", end.toISOString())
    .order("scheduled_at");

  const { data: invoices } = await supabase
    .from("invoices")
    .select("total_kobo, deposit_kobo, status, created_at, payments(amount_kobo, status)");

  const collectedTodayKobo = (invoices ?? [])
    .filter((i) => i.status === "paid" && new Date(i.created_at) >= start)
    .reduce((s, i) => s + i.total_kobo, 0);

  const outstanding = outstandingKobo(invoices ?? []);

  const overdueCount = (invoices ?? []).filter((i) => i.status === "overdue").length;

  const now = new Date();

  // New booking requests: booked jobs created in the last 48h (e.g. from the
  // public booking link) that haven't been assigned yet.
  const twoDaysAgo = new Date(Date.now() - 48 * 60 * 60 * 1000);
  const { data: recent } = await supabase
    .from("jobs")
    .select("id, scheduled_at, created_at, clients(name)")
    .eq("status", "booked")
    .gte("created_at", twoDaysAgo.toISOString())
    .order("created_at", { ascending: false })
    .limit(5);

  const newBookings = (recent ?? []).map((j) => ({
    id: j.id,
    client: (j.clients as unknown as { name: string } | null)?.name ?? "Client",
    when: new Date(j.scheduled_at).toLocaleString("en-NG", {
      day: "numeric",
      month: "short",
      hour: "2-digit",
      minute: "2-digit",
    }),
  }));

  // Collected revenue by month for the last 6 months (paid invoices).
  const months: { label: string; year: number; month: number; kobo: number }[] = [];
  for (let i = 5; i >= 0; i--) {
    const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
    months.push({
      label: d.toLocaleDateString("en-NG", { month: "short" }),
      year: d.getFullYear(),
      month: d.getMonth(),
      kobo: 0,
    });
  }
  for (const inv of invoices ?? []) {
    if (inv.status !== "paid") continue;
    const d = new Date(inv.created_at);
    const bucket = months.find((m) => m.year === d.getFullYear() && m.month === d.getMonth());
    if (bucket) bucket.kobo += inv.total_kobo;
  }
  const monthlyRevenue = months.map((m) => ({ label: m.label, kobo: m.kobo }));

  return {
    newBookings,
    jobsToday: (jobs ?? []).map((j) => ({
      id: j.id,
      when: new Date(j.scheduled_at).toLocaleTimeString("en-NG", {
        hour: "2-digit",
        minute: "2-digit",
      }),
      client: (j.clients as unknown as { name: string } | null)?.name ?? "Client",
      type: j.type,
      status: j.status,
      valueKobo: j.value_kobo,
    })),
    collectedTodayKobo,
    outstandingKobo: outstanding,
    overdueCount,
    monthlyRevenue,
  };
}

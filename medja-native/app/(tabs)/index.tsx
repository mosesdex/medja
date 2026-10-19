import { View, Text, ScrollView, RefreshControl, StyleSheet } from "react-native";
import { router } from "expo-router";
import { SafeAreaView } from "react-native-safe-area-context";
import { supabase } from "@/lib/supabase";
import { useAuth } from "@/lib/auth";
import { useLoad, must } from "@/lib/useLoad";
import { c, labelFor } from "@/lib/theme";
import { formatNaira } from "@/lib/money";
import { outstandingKobo, type InvoiceMoney } from "@/features/invoices/balance";
import { DataState, EmptyState, GroupRow, MoneyPanel, PillButton, SectionLabel, StatusText, statusColor } from "@/components/ui";

interface Job {
  id: string;
  scheduled_at: string;
  type: string;
  status: string;
  value_kobo: number | null;
  clients: { name: string } | null;
  client_sites: { label: string } | null;
}

function greeting(d: Date): string {
  const h = d.getHours();
  return h < 12 ? "Good morning" : h < 17 ? "Good afternoon" : "Good evening";
}

export default function Dashboard() {
  const { member } = useAuth();

  const state = useLoad(async () => {
    const start = new Date();
    start.setHours(0, 0, 0, 0);
    const end = new Date(start.getTime() + 86400000);
    const [j, inv] = await Promise.all([
      supabase
        .from("jobs")
        .select("id, scheduled_at, type, status, value_kobo, clients(name), client_sites(label)")
        .gte("scheduled_at", start.toISOString())
        .lt("scheduled_at", end.toISOString())
        .order("scheduled_at"),
      supabase.from("invoices").select("total_kobo, deposit_kobo, status, created_at, payments(amount_kobo, status)"),
    ]);
    const jobs = (must(j, "today's jobs") ?? []) as unknown as Job[];
    const rows = (must(inv, "invoices") ?? []) as (InvoiceMoney & { status: string; created_at: string })[];
    const unpaid = rows.filter((i) => i.status !== "paid");
    return {
      jobs,
      collected: rows.filter((i) => i.status === "paid" && new Date(i.created_at) >= start).reduce((s, i) => s + i.total_kobo, 0),
      outstanding: outstandingKobo(unpaid),
      unpaidCount: unpaid.length,
    };
  });

  const now = new Date();
  const today = now.toLocaleDateString("en-NG", { weekday: "long", day: "numeric", month: "long" });
  const firstName = member?.name.split(" ")[0] ?? "";

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: c.bg }} edges={["top"]}>
      <ScrollView
        contentContainerStyle={st.wrap}
        refreshControl={<RefreshControl refreshing={state.refreshing} tintColor={c.primary} onRefresh={state.refresh} />}
      >
        {/* Greeting + the one primary action */}
        <View style={st.head}>
          <Text style={st.date} numberOfLines={1}>{today}</Text>
          <PillButton label="New job" onPress={() => router.push("/jobs/new")} />
        </View>
        <Text style={st.title} accessibilityRole="header" numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.75}>
          {greeting(now)}{firstName ? `, ${firstName}` : ""}
        </Text>

        <DataState state={state} rows={3} panel>
          {({ jobs, collected, outstanding, unpaidCount }) => (
            <>
              {/* What's owed is the number worth acting on, so it leads and opens Receivables. */}
              <MoneyPanel
                outstanding={formatNaira(outstanding)}
                hint={unpaidCount === 0 ? "Everyone has paid" : `${unpaidCount} unpaid invoice${unpaidCount === 1 ? "" : "s"}`}
                onOpen={() => router.push("/receivables")}
                left={{ label: "Collected today", value: formatNaira(collected), positive: collected > 0 }}
                right={{ label: "Booked today", value: formatNaira(jobs.reduce((s, x) => s + (x.value_kobo ?? 0), 0)) }}
              />

              <SectionLabel title="Today" detail={jobs.length > 0 ? `${jobs.length} job${jobs.length === 1 ? "" : "s"}` : undefined} />
              {jobs.length === 0 ? (
                <EmptyState
                  icon={{ ios: "calendar.badge.plus", android: "event_available", web: "event_available" }}
                  title="Nothing booked for today"
                  text="Book a job and assign a cleaner. It shows up here on the day."
                  action={{ label: "Book a job", onPress: () => router.push("/jobs/new") }}
                />
              ) : (
                jobs.map((j, idx) => {
                  const time = new Date(j.scheduled_at).toLocaleTimeString("en-NG", { hour: "2-digit", minute: "2-digit" });
                  return (
                    <GroupRow
                      key={j.id}
                      first={idx === 0}
                      last={idx === jobs.length - 1}
                      onPress={() => router.push(`/jobs/${j.id}`)}
                      accessibilityLabel={`${time}, ${j.clients?.name ?? "Client"}, ${labelFor(j.status)}`}
                    >
                      <View style={st.timeCol}>
                        <Text style={st.time}>{time}</Text>
                        <View style={[st.dot, { backgroundColor: statusColor(j.status) }]} />
                      </View>
                      <View style={{ flex: 1, minWidth: 0 }}>
                        <Text style={st.client} numberOfLines={1}>{j.clients?.name ?? "Client"}</Text>
                        <Text style={st.meta} numberOfLines={1}>{[labelFor(j.type), j.client_sites?.label].filter(Boolean).join(" · ")}</Text>
                      </View>
                      <View style={st.right}>
                        <Text style={st.amount}>{formatNaira(j.value_kobo ?? 0)}</Text>
                        <StatusText value={j.status} />
                      </View>
                    </GroupRow>
                  );
                })
              )}
            </>
          )}
        </DataState>
      </ScrollView>
    </SafeAreaView>
  );
}

const st = StyleSheet.create({
  wrap: { paddingHorizontal: 16, paddingTop: 8, paddingBottom: 40 },
  head: { flexDirection: "row", alignItems: "center", gap: 12 },
  date: { flex: 1, fontSize: 15, fontWeight: "600", color: c.muted },
  title: { fontSize: 30, fontWeight: "800", color: c.ink, letterSpacing: -0.4, marginTop: 6, marginBottom: 20 },
  timeCol: { width: 50, alignItems: "flex-start", gap: 6 },
  time: { fontSize: 15, fontWeight: "700", color: c.ink, fontVariant: ["tabular-nums"] },
  dot: { width: 8, height: 8, borderRadius: 4 },
  client: { fontSize: 16, fontWeight: "700", color: c.ink },
  meta: { fontSize: 13, color: c.muted, marginTop: 2 },
  right: { alignItems: "flex-end", gap: 3 },
  amount: { fontSize: 15, fontWeight: "700", color: c.ink, fontVariant: ["tabular-nums"] },
});

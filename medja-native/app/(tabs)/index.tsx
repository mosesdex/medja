import { useCallback, useState } from "react";
import { View, Text, ScrollView, RefreshControl, Pressable, StyleSheet } from "react-native";
import { useFocusEffect, router } from "expo-router";
import { SafeAreaView } from "react-native-safe-area-context";
import { SymbolView } from "expo-symbols";
import { supabase } from "@/lib/supabase";
import { useAuth } from "@/lib/auth";
import { c, badgeStyle, badgeLabel } from "@/lib/theme";
import { formatNaira } from "@/lib/money";

interface Job {
  id: string;
  scheduled_at: string;
  type: string;
  status: string;
  value_kobo: number | null;
  clients: { name: string } | null;
  client_sites: { label: string } | null;
}

const TYPE_LABEL: Record<string, string> = {
  residential: "Residential",
  commercial: "Commercial",
  post_construction: "Post-construction",
};

function greeting(d: Date): string {
  const h = d.getHours();
  return h < 12 ? "Good morning" : h < 17 ? "Good afternoon" : "Good evening";
}

function statusLabel(s: string): string {
  return badgeLabel[s] ?? s.charAt(0).toUpperCase() + s.slice(1);
}

export default function Dashboard() {
  const { member } = useAuth();
  const [jobs, setJobs] = useState<Job[]>([]);
  const [collected, setCollected] = useState(0);
  const [outstanding, setOutstanding] = useState(0);
  const [unpaidCount, setUnpaidCount] = useState(0);
  const [loaded, setLoaded] = useState(false);
  const [refreshing, setRefreshing] = useState(false);

  const load = useCallback(async () => {
    const start = new Date();
    start.setHours(0, 0, 0, 0);
    const end = new Date(start.getTime() + 86400000);
    const { data: j } = await supabase
      .from("jobs")
      .select("id, scheduled_at, type, status, value_kobo, clients(name), client_sites(label)")
      .gte("scheduled_at", start.toISOString())
      .lt("scheduled_at", end.toISOString())
      .order("scheduled_at");
    setJobs((j as unknown as Job[]) ?? []);
    const { data: inv } = await supabase.from("invoices").select("total_kobo, deposit_kobo, status, created_at");
    const rows = (inv ?? []) as { total_kobo: number; deposit_kobo: number; status: string; created_at: string }[];
    const unpaid = rows.filter((i) => i.status !== "paid");
    setCollected(rows.filter((i) => i.status === "paid" && new Date(i.created_at) >= start).reduce((s, i) => s + i.total_kobo, 0));
    setOutstanding(unpaid.reduce((s, i) => s + (i.total_kobo - i.deposit_kobo), 0));
    setUnpaidCount(unpaid.length);
    setLoaded(true);
  }, []);

  useFocusEffect(useCallback(() => { load(); }, [load]));

  const now = new Date();
  const today = now.toLocaleDateString("en-NG", { weekday: "long", day: "numeric", month: "long" });
  const firstName = member?.name.split(" ")[0] ?? "";
  const todayValue = jobs.reduce((s, j) => s + (j.value_kobo ?? 0), 0);

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: c.bg }} edges={["top"]}>
      <ScrollView
        contentContainerStyle={st.wrap}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            tintColor={c.primary}
            onRefresh={async () => { setRefreshing(true); await load(); setRefreshing(false); }}
          />
        }
      >
        {/* Greeting + the one primary action */}
        <View style={st.head}>
          <Text style={st.date} numberOfLines={1}>{today}</Text>
          <Pressable
            onPress={() => router.push("/jobs/new")}
            accessibilityRole="button"
            accessibilityLabel="New job"
            hitSlop={6}
            style={({ pressed }) => [st.newBtn, pressed && { backgroundColor: c.primaryDark }]}
          >
            <SymbolView name={{ ios: "plus", android: "add", web: "add" }} tintColor={c.white} size={16} weight="bold" />
            <Text style={st.newBtnText}>New job</Text>
          </Pressable>
        </View>
        <Text style={st.title} numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.75}>
          {greeting(now)}{firstName ? `, ${firstName}` : ""}
        </Text>

        {/* Money: what's owed is the number worth acting on, so it leads and opens Receivables */}
        <View style={st.panel}>
          <Pressable
            onPress={() => router.push("/receivables")}
            accessibilityRole="button"
            accessibilityLabel={`Outstanding ${formatNaira(outstanding)}, ${unpaidCount} unpaid invoices. Open receivables`}
            style={({ pressed }) => [st.owed, pressed && { backgroundColor: c.mutedBg }]}
          >
            <View style={{ flex: 1 }}>
              <Text style={st.panelLabel}>Outstanding</Text>
              <Text style={st.owedValue} numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.6}>
                {formatNaira(outstanding)}
              </Text>
              <Text style={st.panelHint}>
                {unpaidCount === 0 ? "Everyone has paid" : `${unpaidCount} unpaid invoice${unpaidCount === 1 ? "" : "s"}`}
              </Text>
            </View>
            <SymbolView name={{ ios: "chevron.right", android: "chevron_right", web: "chevron_right" }} tintColor={c.muted} size={14} weight="semibold" />
          </Pressable>
          <View style={st.split}>
            <View style={st.splitCell}>
              <Text style={st.panelLabel}>Collected today</Text>
              <Text style={[st.splitValue, { color: collected > 0 ? c.accent : c.ink }]} numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.6}>
                {formatNaira(collected)}
              </Text>
            </View>
            <View style={st.splitRule} />
            <View style={st.splitCell}>
              <Text style={st.panelLabel}>Booked today</Text>
              <Text style={st.splitValue} numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.6}>
                {formatNaira(todayValue)}
              </Text>
            </View>
          </View>
        </View>

        {/* Today's schedule */}
        <View style={st.sectionHead}>
          <Text style={st.section}>Today</Text>
          {jobs.length > 0 ? (
            <Text style={st.sectionMeta}>{jobs.length} job{jobs.length === 1 ? "" : "s"}</Text>
          ) : null}
        </View>

        {!loaded ? null : jobs.length === 0 ? (
          <View style={st.empty}>
            <SymbolView name={{ ios: "calendar.badge.plus", android: "event_available", web: "event_available" }} tintColor={c.primary} size={28} />
            <Text style={st.emptyTitle}>Nothing booked for today</Text>
            <Text style={st.emptyText}>Book a job and assign a cleaner. It shows up here on the day.</Text>
            <Pressable
              onPress={() => router.push("/jobs/new")}
              accessibilityRole="button"
              style={({ pressed }) => [st.emptyBtn, pressed && { opacity: 0.7 }]}
            >
              <Text style={st.emptyBtnText}>Book a job</Text>
            </Pressable>
          </View>
        ) : (
          <View style={st.list}>
            {jobs.map((j, idx) => {
              const tone = badgeStyle[j.status] ?? { bg: c.mutedBg, fg: c.muted };
              const time = new Date(j.scheduled_at).toLocaleTimeString("en-NG", { hour: "2-digit", minute: "2-digit" });
              return (
                <Pressable
                  key={j.id}
                  onPress={() => router.push(`/jobs/${j.id}`)}
                  accessibilityRole="button"
                  accessibilityLabel={`${time}, ${j.clients?.name ?? "Client"}, ${statusLabel(j.status)}`}
                  style={({ pressed }) => [st.row, idx > 0 && st.rowRule, pressed && { backgroundColor: c.mutedBg }]}
                >
                  <View style={st.timeCol}>
                    <Text style={st.time}>{time}</Text>
                    <View style={[st.dot, { backgroundColor: tone.fg }]} />
                  </View>
                  <View style={{ flex: 1, minWidth: 0 }}>
                    <Text style={st.client} numberOfLines={1}>{j.clients?.name ?? "Client"}</Text>
                    <Text style={st.meta} numberOfLines={1}>
                      {[TYPE_LABEL[j.type] ?? j.type, j.client_sites?.label].filter(Boolean).join(" · ")}
                    </Text>
                  </View>
                  <View style={st.right}>
                    <Text style={st.amount}>{formatNaira(j.value_kobo ?? 0)}</Text>
                    <Text style={[st.status, { color: tone.fg }]}>{statusLabel(j.status)}</Text>
                  </View>
                </Pressable>
              );
            })}
          </View>
        )}
      </ScrollView>
    </SafeAreaView>
  );
}

const st = StyleSheet.create({
  wrap: { paddingHorizontal: 16, paddingTop: 8, paddingBottom: 40 },

  head: { flexDirection: "row", alignItems: "center", gap: 12 },
  date: { flex: 1, fontSize: 15, fontWeight: "600", color: c.muted },
  title: { fontSize: 30, fontWeight: "800", color: c.ink, letterSpacing: -0.4, marginTop: 6, marginBottom: 20 },
  newBtn: {
    flexDirection: "row", alignItems: "center", gap: 6, minHeight: 44,
    paddingHorizontal: 14, borderRadius: 22, backgroundColor: c.primary,
  },
  newBtnText: { color: c.white, fontWeight: "700", fontSize: 15 },

  panel: {
    backgroundColor: c.card, borderRadius: 16, borderWidth: 1, borderColor: c.line,
    overflow: "hidden", marginBottom: 28,
  },
  owed: { flexDirection: "row", alignItems: "center", gap: 12, padding: 16 },
  panelLabel: { fontSize: 13, fontWeight: "600", color: c.muted },
  owedValue: { fontSize: 34, fontWeight: "800", color: c.amber, fontVariant: ["tabular-nums"], letterSpacing: -0.5, marginTop: 2 },
  panelHint: { fontSize: 13, color: c.muted, marginTop: 2 },
  split: { flexDirection: "row", borderTopWidth: 1, borderTopColor: c.line },
  splitCell: { flex: 1, paddingHorizontal: 16, paddingVertical: 12 },
  splitRule: { width: 1, backgroundColor: c.line },
  splitValue: { fontSize: 19, fontWeight: "700", color: c.ink, fontVariant: ["tabular-nums"], marginTop: 2 },

  sectionHead: { flexDirection: "row", alignItems: "baseline", justifyContent: "space-between", marginBottom: 8 },
  section: { fontSize: 20, fontWeight: "800", color: c.ink },
  sectionMeta: { fontSize: 13, fontWeight: "600", color: c.muted },

  list: { backgroundColor: c.card, borderRadius: 16, borderWidth: 1, borderColor: c.line, overflow: "hidden" },
  row: { flexDirection: "row", alignItems: "center", gap: 12, paddingHorizontal: 14, paddingVertical: 14, minHeight: 64 },
  rowRule: { borderTopWidth: 1, borderTopColor: c.line },
  timeCol: { width: 50, alignItems: "flex-start", gap: 6 },
  time: { fontSize: 15, fontWeight: "700", color: c.ink, fontVariant: ["tabular-nums"] },
  dot: { width: 8, height: 8, borderRadius: 4 },
  client: { fontSize: 16, fontWeight: "700", color: c.ink },
  meta: { fontSize: 13, color: c.muted, marginTop: 2 },
  right: { alignItems: "flex-end", gap: 3 },
  amount: { fontSize: 15, fontWeight: "700", color: c.ink, fontVariant: ["tabular-nums"] },
  status: { fontSize: 12, fontWeight: "700" },

  empty: {
    alignItems: "center", backgroundColor: c.card, borderRadius: 16, borderWidth: 1, borderColor: c.line,
    paddingVertical: 28, paddingHorizontal: 24, gap: 6,
  },
  emptyTitle: { fontSize: 16, fontWeight: "700", color: c.ink, marginTop: 4 },
  emptyText: { fontSize: 14, color: c.muted, textAlign: "center", lineHeight: 20 },
  emptyBtn: { marginTop: 8, minHeight: 44, paddingHorizontal: 18, borderRadius: 22, backgroundColor: c.primarySoft, justifyContent: "center" },
  emptyBtnText: { color: c.primary, fontWeight: "700", fontSize: 15 },
});

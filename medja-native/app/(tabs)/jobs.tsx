import { useCallback, useState } from "react";
import { View, Text, ScrollView, RefreshControl, Pressable, StyleSheet } from "react-native";
import { useFocusEffect, router } from "expo-router";
import { SafeAreaView } from "react-native-safe-area-context";
import { SymbolView } from "expo-symbols";
import { supabase } from "@/lib/supabase";
import { c } from "@/lib/theme";
import { formatNaira } from "@/lib/money";
import { GroupRow, ScreenHeader, SectionLabel, StatusText, statusColor } from "@/components/ui";

interface Job {
  id: string;
  scheduled_at: string;
  type: string;
  status: string;
  value_kobo: number | null;
  clients: { name: string } | null;
  client_sites: { label: string } | null;
}

interface Day { key: string; title: string; jobs: Job[] }

const TYPE_LABEL: Record<string, string> = {
  residential: "Residential",
  commercial: "Commercial",
  post_construction: "Post-construction",
};

const SELECT = "id, scheduled_at, type, status, value_kobo, clients(name), client_sites(label)";

function dayKey(d: Date): string {
  return `${d.getFullYear()}-${d.getMonth()}-${d.getDate()}`;
}

function dayTitle(d: Date, today: Date): string {
  const diff = Math.round((new Date(d).setHours(0, 0, 0, 0) - today.getTime()) / 86400000);
  if (diff === 0) return "Today";
  if (diff === 1) return "Tomorrow";
  if (diff === -1) return "Yesterday";
  return d.toLocaleDateString("en-NG", { weekday: "short", day: "numeric", month: "short" });
}

/** Group jobs (already in display order) into consecutive day buckets. */
function byDay(jobs: Job[], today: Date): Day[] {
  const out: Day[] = [];
  for (const j of jobs) {
    const d = new Date(j.scheduled_at);
    const key = dayKey(d);
    const last = out[out.length - 1];
    if (last && last.key === key) last.jobs.push(j);
    else out.push({ key, title: dayTitle(d, today), jobs: [j] });
  }
  // Days may run newest-first (Earlier), but each day reads morning to evening.
  for (const day of out) day.jobs.sort((a, b) => a.scheduled_at.localeCompare(b.scheduled_at));
  return out;
}

export default function Jobs() {
  const [upcoming, setUpcoming] = useState<Day[]>([]);
  const [earlier, setEarlier] = useState<Day[]>([]);
  const [loaded, setLoaded] = useState(false);
  const [refreshing, setRefreshing] = useState(false);

  const load = useCallback(async () => {
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const [next, past] = await Promise.all([
      supabase.from("jobs").select(SELECT).gte("scheduled_at", today.toISOString())
        .order("scheduled_at", { ascending: true }).limit(60),
      supabase.from("jobs").select(SELECT).lt("scheduled_at", today.toISOString())
        .order("scheduled_at", { ascending: false }).limit(40),
    ]);
    setUpcoming(byDay((next.data as unknown as Job[]) ?? [], today));
    setEarlier(byDay((past.data as unknown as Job[]) ?? [], today));
    setLoaded(true);
  }, []);

  useFocusEffect(useCallback(() => { load(); }, [load]));

  const renderDay = (day: Day) => {
    const total = day.jobs.reduce((s, j) => s + (j.value_kobo ?? 0), 0);
    return (
      <View key={day.key}>
        <SectionLabel
          title={day.title}
          detail={`${day.jobs.length} job${day.jobs.length === 1 ? "" : "s"} · ${formatNaira(total)}`}
        />
        {day.jobs.map((j, idx) => {
          const time = new Date(j.scheduled_at).toLocaleTimeString("en-NG", { hour: "2-digit", minute: "2-digit" });
          return (
            <GroupRow
              key={j.id}
              first={idx === 0}
              last={idx === day.jobs.length - 1}
              onPress={() => router.push(`/jobs/${j.id}`)}
              accessibilityLabel={`${day.title} ${time}, ${j.clients?.name ?? "Client"}, ${j.status.replace("_", " ")}`}
            >
              <View style={st.timeCol}>
                <Text style={st.time}>{time}</Text>
                <View style={[st.dot, { backgroundColor: statusColor(j.status) }]} />
              </View>
              <View style={{ flex: 1, minWidth: 0 }}>
                <Text style={st.client} numberOfLines={1}>{j.clients?.name ?? "Client"}</Text>
                <Text style={st.meta} numberOfLines={1}>
                  {[TYPE_LABEL[j.type] ?? j.type, j.client_sites?.label].filter(Boolean).join(" · ")}
                </Text>
              </View>
              <View style={st.right}>
                <Text style={st.amount}>{formatNaira(j.value_kobo ?? 0)}</Text>
                <StatusText value={j.status} />
              </View>
            </GroupRow>
          );
        })}
      </View>
    );
  };

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: c.bg }} edges={["top"]}>
      <ScreenHeader title="Jobs" action={{ label: "New job", onPress: () => router.push("/jobs/new") }} />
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
        {!loaded ? null : upcoming.length === 0 && earlier.length === 0 ? (
          <View style={st.empty}>
            <SymbolView name={{ ios: "calendar.badge.plus", android: "event_available", web: "event_available" }} tintColor={c.primary} size={28} />
            <Text style={st.emptyTitle}>No jobs yet</Text>
            <Text style={st.emptyText}>Book your first job, pick a client and a time, and assign a cleaner.</Text>
            <Pressable
              onPress={() => router.push("/jobs/new")}
              accessibilityRole="button"
              style={({ pressed }) => [st.emptyBtn, pressed && { opacity: 0.7 }]}
            >
              <Text style={st.emptyBtnText}>Book a job</Text>
            </Pressable>
          </View>
        ) : (
          <>
            {upcoming.length === 0 ? (
              <View style={[st.empty, { marginTop: 8 }]}>
                <Text style={st.emptyTitle}>Nothing coming up</Text>
                <Text style={st.emptyText}>No jobs booked from today on.</Text>
              </View>
            ) : (
              upcoming.map(renderDay)
            )}
            {earlier.length > 0 ? (
              <>
                <Text style={st.divider} accessibilityRole="header">Earlier</Text>
                {earlier.map(renderDay)}
              </>
            ) : null}
          </>
        )}
      </ScrollView>
    </SafeAreaView>
  );
}

const st = StyleSheet.create({
  wrap: { paddingHorizontal: 16, paddingBottom: 40 },
  timeCol: { width: 50, alignItems: "flex-start", gap: 6 },
  time: { fontSize: 15, fontWeight: "700", color: c.ink, fontVariant: ["tabular-nums"] },
  dot: { width: 8, height: 8, borderRadius: 4 },
  client: { fontSize: 16, fontWeight: "700", color: c.ink },
  meta: { fontSize: 13, color: c.muted, marginTop: 2 },
  right: { alignItems: "flex-end", gap: 3 },
  amount: { fontSize: 15, fontWeight: "700", color: c.ink, fontVariant: ["tabular-nums"] },
  divider: { fontSize: 22, fontWeight: "800", color: c.ink, marginTop: 32 },

  empty: {
    alignItems: "center", backgroundColor: c.card, borderRadius: 16, borderWidth: 1, borderColor: c.line,
    paddingVertical: 28, paddingHorizontal: 24, gap: 6,
  },
  emptyTitle: { fontSize: 16, fontWeight: "700", color: c.ink, marginTop: 4 },
  emptyText: { fontSize: 14, color: c.muted, textAlign: "center", lineHeight: 20 },
  emptyBtn: { marginTop: 8, minHeight: 44, paddingHorizontal: 18, borderRadius: 22, backgroundColor: c.primarySoft, justifyContent: "center" },
  emptyBtnText: { color: c.primary, fontWeight: "700", fontSize: 15 },
});

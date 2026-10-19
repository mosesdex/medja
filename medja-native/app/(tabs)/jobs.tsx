import { View, Text, ScrollView, RefreshControl, StyleSheet } from "react-native";
import { router } from "expo-router";
import { SafeAreaView } from "react-native-safe-area-context";
import { supabase } from "@/lib/supabase";
import { useLoad, must } from "@/lib/useLoad";
import { c, labelFor } from "@/lib/theme";
import { formatNaira } from "@/lib/money";
import { DataState, EmptyState, GroupRow, ScreenHeader, SectionLabel, StatusText, statusColor } from "@/components/ui";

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

const SELECT = "id, scheduled_at, type, status, value_kobo, clients(name), client_sites(label)";

function dayTitle(d: Date, today: Date): string {
  const diff = Math.round((new Date(d).setHours(0, 0, 0, 0) - today.getTime()) / 86400000);
  if (diff === 0) return "Today";
  if (diff === 1) return "Tomorrow";
  if (diff === -1) return "Yesterday";
  return d.toLocaleDateString("en-NG", { weekday: "short", day: "numeric", month: "short" });
}

/** Group jobs (already in display order) into day buckets; each day reads morning to evening. */
function byDay(jobs: Job[], today: Date): Day[] {
  const out: Day[] = [];
  for (const j of jobs) {
    const d = new Date(j.scheduled_at);
    const key = `${d.getFullYear()}-${d.getMonth()}-${d.getDate()}`;
    const last = out[out.length - 1];
    if (last && last.key === key) last.jobs.push(j);
    else out.push({ key, title: dayTitle(d, today), jobs: [j] });
  }
  for (const day of out) day.jobs.sort((a, b) => a.scheduled_at.localeCompare(b.scheduled_at));
  return out;
}

export default function Jobs() {
  const state = useLoad(async () => {
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const [next, past] = await Promise.all([
      supabase.from("jobs").select(SELECT).gte("scheduled_at", today.toISOString()).order("scheduled_at", { ascending: true }).limit(60),
      supabase.from("jobs").select(SELECT).lt("scheduled_at", today.toISOString()).order("scheduled_at", { ascending: false }).limit(40),
    ]);
    return {
      upcoming: byDay((must(next, "upcoming jobs") ?? []) as unknown as Job[], today),
      earlier: byDay((must(past, "past jobs") ?? []) as unknown as Job[], today),
    };
  });

  const renderDay = (day: Day) => {
    const total = day.jobs.reduce((s, j) => s + (j.value_kobo ?? 0), 0);
    return (
      <View key={day.key}>
        <SectionLabel title={day.title} detail={`${day.jobs.length} job${day.jobs.length === 1 ? "" : "s"} · ${formatNaira(total)}`} />
        {day.jobs.map((j, idx) => {
          const time = new Date(j.scheduled_at).toLocaleTimeString("en-NG", { hour: "2-digit", minute: "2-digit" });
          return (
            <GroupRow
              key={j.id}
              first={idx === 0}
              last={idx === day.jobs.length - 1}
              onPress={() => router.push(`/jobs/${j.id}`)}
              accessibilityLabel={`${day.title} ${time}, ${j.clients?.name ?? "Client"}, ${labelFor(j.status)}`}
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
        })}
      </View>
    );
  };

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: c.bg }} edges={["top"]}>
      <ScreenHeader title="Jobs" action={{ label: "New job", onPress: () => router.push("/jobs/new") }} />
      <ScrollView
        contentContainerStyle={st.wrap}
        refreshControl={<RefreshControl refreshing={state.refreshing} tintColor={c.primary} onRefresh={state.refresh} />}
      >
        <DataState state={state} rows={6}>
          {({ upcoming, earlier }) =>
            upcoming.length === 0 && earlier.length === 0 ? (
              <EmptyState
                icon={{ ios: "calendar.badge.plus", android: "event_available", web: "event_available" }}
                title="No jobs yet"
                text="Book your first job: pick a client and a time, then assign a cleaner."
                action={{ label: "Book a job", onPress: () => router.push("/jobs/new") }}
              />
            ) : (
              <>
                {upcoming.length === 0 ? (
                  <EmptyState
                    icon={{ ios: "calendar", android: "event", web: "event" }}
                    title="Nothing coming up"
                    text="No jobs booked from today on."
                    action={{ label: "Book a job", onPress: () => router.push("/jobs/new") }}
                  />
                ) : upcoming.map(renderDay)}
                {earlier.length > 0 ? (
                  <>
                    <Text style={st.divider} accessibilityRole="header">Earlier</Text>
                    {earlier.map(renderDay)}
                  </>
                ) : null}
              </>
            )
          }
        </DataState>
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
});

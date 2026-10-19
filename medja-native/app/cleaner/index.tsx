import { View, Text, ScrollView, RefreshControl, StyleSheet } from "react-native";
import { router } from "expo-router";
import { SafeAreaView } from "react-native-safe-area-context";
import { supabase } from "@/lib/supabase";
import { useAuth } from "@/lib/auth";
import { useLoad, must } from "@/lib/useLoad";
import { c, labelFor } from "@/lib/theme";
import { DataState, EmptyState, GroupRow, SectionLabel, StatusText, statusColor } from "@/components/ui";

interface Job {
  id: string; scheduled_at: string; type: string; status: string;
  clients: { name: string } | null; client_sites: { label: string; address: string | null } | null;
}

function greeting(d: Date): string {
  const h = d.getHours();
  return h < 12 ? "Good morning" : h < 17 ? "Good afternoon" : "Good evening";
}

export default function CleanerJobs() {
  const { member } = useAuth();
  const state = useLoad(async () => {
    const start = new Date();
    start.setHours(0, 0, 0, 0);
    // RLS (jobs_select_assigned) limits this to jobs assigned to this cleaner.
    const jobs = (must(
      await supabase
        .from("jobs")
        .select("id, scheduled_at, type, status, clients(name), client_sites(label, address)")
        .gte("scheduled_at", new Date(start.getTime() - 7 * 86400000).toISOString())
        .order("scheduled_at"),
      "your jobs",
    ) ?? []) as unknown as Job[];
    const end = new Date(start.getTime() + 86400000);
    return {
      today: jobs.filter((j) => new Date(j.scheduled_at) >= start && new Date(j.scheduled_at) < end),
      upcoming: jobs.filter((j) => new Date(j.scheduled_at) >= end),
      recent: jobs.filter((j) => new Date(j.scheduled_at) < start).reverse(),
    };
  });

  const now = new Date();
  const first = member?.name.split(" ")[0] ?? "";

  const rows = (list: Job[], withDate: boolean) =>
    list.map((j, idx) => {
      const d = new Date(j.scheduled_at);
      const time = d.toLocaleTimeString("en-NG", { hour: "2-digit", minute: "2-digit" });
      const day = d.toLocaleDateString("en-NG", { weekday: "short", day: "numeric", month: "short" });
      return (
        <GroupRow
          key={j.id}
          first={idx === 0}
          last={idx === list.length - 1}
          onPress={() => router.push(`/jobs/${j.id}`)}
          accessibilityLabel={`${withDate ? day + " " : ""}${time}, ${j.clients?.name ?? "Client"}, ${labelFor(j.status)}`}
        >
          <View style={st.timeCol}>
            <Text style={st.time}>{time}</Text>
            {withDate ? <Text style={st.day}>{day}</Text> : <View style={[st.dot, { backgroundColor: statusColor(j.status) }]} />}
          </View>
          <View style={{ flex: 1, minWidth: 0 }}>
            <Text style={st.client} numberOfLines={1}>{j.clients?.name ?? "Client"}</Text>
            <Text style={st.meta} numberOfLines={1}>
              {[labelFor(j.type), j.client_sites?.address ?? j.client_sites?.label].filter(Boolean).join(" · ")}
            </Text>
          </View>
          <StatusText value={j.status} />
        </GroupRow>
      );
    });

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: c.bg }} edges={["top"]}>
      <ScrollView
        contentContainerStyle={st.wrap}
        refreshControl={<RefreshControl refreshing={state.refreshing} onRefresh={state.refresh} tintColor={c.primary} />}
      >
        <Text style={st.date}>{now.toLocaleDateString("en-NG", { weekday: "long", day: "numeric", month: "long" })}</Text>
        <ScreenHeaderInline title={`${greeting(now)}${first ? `, ${first}` : ""}`} />

        <DataState state={state} rows={3}>
          {({ today, upcoming, recent }) => (
            <>
              <SectionLabel title="Today" detail={today.length ? `${today.length} job${today.length === 1 ? "" : "s"}` : undefined} />
              {today.length === 0 ? (
                <EmptyState
                  icon={{ ios: "sun.max.fill", android: "wb_sunny", web: "wb_sunny" }}
                  title="No jobs today"
                  text="Your supervisor will assign you. New jobs appear here, with the address and checklist."
                />
              ) : rows(today, false)}

              {upcoming.length > 0 ? (
                <>
                  <SectionLabel title="Coming up" detail={`${upcoming.length}`} />
                  {rows(upcoming, true)}
                </>
              ) : null}

              {recent.length > 0 ? (
                <>
                  <SectionLabel title="Last 7 days" />
                  {rows(recent, true)}
                </>
              ) : null}
            </>
          )}
        </DataState>
      </ScrollView>
    </SafeAreaView>
  );
}

/** Large greeting title; this screen pads the whole scroll, so no ScreenHeader. */
function ScreenHeaderInline({ title }: { title: string }) {
  return <Text style={st.title} accessibilityRole="header" numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.75}>{title}</Text>;
}

const st = StyleSheet.create({
  wrap: { paddingHorizontal: 16, paddingTop: 8, paddingBottom: 40 },
  date: { fontSize: 15, fontWeight: "600", color: c.muted },
  title: { fontSize: 30, fontWeight: "800", color: c.ink, letterSpacing: -0.4, marginTop: 6, marginBottom: 4 },
  timeCol: { width: 66, alignItems: "flex-start", gap: 4 },
  time: { fontSize: 15, fontWeight: "700", color: c.ink, fontVariant: ["tabular-nums"] },
  day: { fontSize: 12, fontWeight: "600", color: c.muted },
  dot: { width: 8, height: 8, borderRadius: 4 },
  client: { fontSize: 16, fontWeight: "700", color: c.ink },
  meta: { fontSize: 13, color: c.muted, marginTop: 2 },
});


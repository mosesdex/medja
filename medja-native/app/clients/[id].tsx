import { View, Text, Linking, StyleSheet } from "react-native";
import { Stack, useLocalSearchParams, router } from "expo-router";
import { supabase } from "@/lib/supabase";
import { useLoad, must } from "@/lib/useLoad";
import { c, labelFor } from "@/lib/theme";
import { formatNaira } from "@/lib/money";
import { waLink } from "@/lib/whatsapp";
import { outstandingKobo, type InvoiceMoney } from "@/features/invoices/balance";
import {
  Button, DataState, DetailRow, FormSection, GroupRow, Screen, SectionLabel, StatusText, statusColor,
} from "@/components/ui";

interface Client { id: string; name: string; phone: string | null; kind: string | null; notes: string | null }
interface Site { id: string; label: string; address: string | null; access_note: string | null }
interface Job { id: string; type: string; status: string; scheduled_at: string; value_kobo: number | null }

export default function ClientDetail() {
  const { id } = useLocalSearchParams<{ id: string }>();

  const state = useLoad(async () => {
    const [cl, s, j, inv] = await Promise.all([
      supabase.from("clients").select("id, name, phone, kind, notes").eq("id", id).maybeSingle(),
      supabase.from("client_sites").select("id, label, address, access_note").eq("client_id", id).order("label"),
      supabase.from("jobs").select("id, type, status, scheduled_at, value_kobo").eq("client_id", id).order("scheduled_at", { ascending: false }).limit(10),
      supabase.from("invoices").select("total_kobo, deposit_kobo, status, payments(amount_kobo, status)").eq("client_id", id),
    ]);
    const client = must(cl, "this client") as Client | null;
    if (!client) throw new Error("This client was deleted or you don't have access to it.");
    const rows = (must(inv, "invoices") ?? []) as (InvoiceMoney & { status: string })[];
    return {
      client,
      sites: (must(s, "sites") ?? []) as Site[],
      jobs: (must(j, "jobs") ?? []) as Job[],
      ltv: rows.filter((i) => i.status === "paid").reduce((a, i) => a + i.total_kobo, 0),
      outstanding: outstandingKobo(rows),
    };
  });

  const title = state.data?.client.name ?? "Client";

  if (!state.data) {
    return (
      <>
        <Stack.Screen options={{ title }} />
        <Screen><DataState state={state} rows={4}>{() => null}</DataState></Screen>
      </>
    );
  }

  const { client, sites, jobs, ltv, outstanding } = state.data;
  const wa = client.phone ? waLink(client.phone, `Hello ${client.name}, `) : null;

  return (
    <>
      <Stack.Screen options={{ title }} />
      <Screen
        refreshing={state.refreshing}
        onRefresh={state.refresh}
        footer={
          <Button
            title="Book a job"
            icon={{ ios: "calendar.badge.plus", android: "event", web: "event" }}
            onPress={() => router.push(`/jobs/new?client=${client.id}`)}
          />
        }
      >
        <View style={st.hero}>
          {client.kind ? <StatusText value={client.kind} /> : null}
          <Text style={st.name}>{client.name}</Text>
          <Text style={st.phone}>{client.phone ?? "No phone saved"}</Text>
        </View>

        <View style={st.money}>
          <View style={st.moneyCell}>
            <Text style={st.moneyLabel}>Paid to date</Text>
            <Text style={[st.moneyValue, { color: ltv > 0 ? c.accent : c.ink }]} numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.6}>
              {formatNaira(ltv)}
            </Text>
          </View>
          <View style={st.moneyRule} />
          <View style={st.moneyCell}>
            <Text style={st.moneyLabel}>Owes you</Text>
            <Text style={[st.moneyValue, { color: outstanding > 0 ? c.amber : c.ink }]} numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.6}>
              {formatNaira(outstanding)}
            </Text>
          </View>
        </View>

        {wa ? (
          <View style={{ marginBottom: 20 }}>
            <Button title="Message on WhatsApp" variant="outline" icon={{ ios: "message.fill", android: "chat", web: "chat" }} onPress={() => Linking.openURL(wa)} />
          </View>
        ) : null}

        {client.notes ? (
          <FormSection title="Notes">
            <Text style={st.notes}>{client.notes}</Text>
          </FormSection>
        ) : null}

        <FormSection title={sites.length === 1 ? "Site" : `Sites · ${sites.length}`}>
          {sites.length === 0 ? (
            <Text style={st.notes}>No site saved yet. Add one when you book this client's first job.</Text>
          ) : (
            sites.map((s, i) => (
              <DetailRow
                key={s.id}
                label={s.label}
                last={i === sites.length - 1}
                value={
                  <View style={{ alignItems: "flex-end" }}>
                    <Text style={st.siteAddr}>{s.address ?? "No address"}</Text>
                    {s.access_note ? <Text style={st.siteNote}>{s.access_note}</Text> : null}
                  </View>
                }
              />
            ))
          )}
        </FormSection>

        <SectionLabel title="Recent jobs" detail={jobs.length ? `${jobs.length}` : undefined} />
        {jobs.length === 0 ? (
          <Text style={st.notes}>No jobs yet.</Text>
        ) : (
          jobs.map((j, idx) => (
            <GroupRow
              key={j.id}
              first={idx === 0}
              last={idx === jobs.length - 1}
              onPress={() => router.push(`/jobs/${j.id}`)}
              accessibilityLabel={`${new Date(j.scheduled_at).toDateString()}, ${labelFor(j.type)}, ${labelFor(j.status)}`}
            >
              <View style={[st.dot, { backgroundColor: statusColor(j.status) }]} />
              <View style={{ flex: 1, minWidth: 0 }}>
                <Text style={st.jobDate}>
                  {new Date(j.scheduled_at).toLocaleDateString("en-NG", { weekday: "short", day: "numeric", month: "short", year: "numeric" })}
                </Text>
                <Text style={st.jobMeta}>{labelFor(j.type)}</Text>
              </View>
              <View style={{ alignItems: "flex-end", gap: 3 }}>
                <Text style={st.amount}>{formatNaira(j.value_kobo ?? 0)}</Text>
                <StatusText value={j.status} />
              </View>
            </GroupRow>
          ))
        )}
      </Screen>
    </>
  );
}

const st = StyleSheet.create({
  hero: { marginBottom: 16, gap: 2 },
  name: { fontSize: 28, fontWeight: "800", color: c.ink, letterSpacing: -0.3 },
  phone: { fontSize: 15, color: c.muted, fontVariant: ["tabular-nums"] },
  money: { flexDirection: "row", backgroundColor: c.card, borderRadius: 16, borderWidth: 1, borderColor: c.line, marginBottom: 12 },
  moneyCell: { flex: 1, padding: 16 },
  moneyRule: { width: 1, backgroundColor: c.line },
  moneyLabel: { fontSize: 13, fontWeight: "600", color: c.muted },
  moneyValue: { fontSize: 22, fontWeight: "800", color: c.ink, fontVariant: ["tabular-nums"], marginTop: 2 },
  notes: { fontSize: 15, color: c.ink, lineHeight: 21 },
  siteAddr: { fontSize: 15, fontWeight: "600", color: c.ink, textAlign: "right" },
  siteNote: { fontSize: 13, color: c.muted, textAlign: "right", marginTop: 2 },
  dot: { width: 8, height: 8, borderRadius: 4 },
  jobDate: { fontSize: 16, fontWeight: "700", color: c.ink },
  jobMeta: { fontSize: 13, color: c.muted, marginTop: 2 },
  amount: { fontSize: 15, fontWeight: "700", color: c.ink, fontVariant: ["tabular-nums"] },
});

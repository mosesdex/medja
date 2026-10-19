import { View, Text, StyleSheet } from "react-native";
import { Stack } from "expo-router";
import { SymbolView } from "expo-symbols";
import { supabase } from "@/lib/supabase";
import { useLoad, must } from "@/lib/useLoad";
import { c, labelFor, badgeStyle } from "@/lib/theme";
import { formatNaira } from "@/lib/money";
import { DataState, EmptyState, FormSection, GroupRow, Screen, SectionLabel } from "@/components/ui";

export default function Reports() {
  const state = useLoad(async () => {
    const [paid, jobs, exp, ratings] = await Promise.all([
      supabase.from("invoices").select("total_kobo, clients(name)").eq("status", "paid"),
      supabase.from("jobs").select("type, value_kobo"),
      supabase.from("expenses").select("amount_kobo"),
      supabase.from("ratings").select("stars"),
    ]);
    const p = (must(paid, "revenue") ?? []) as unknown as { total_kobo: number; clients: { name: string } | null }[];
    const j = (must(jobs, "jobs") ?? []) as { type: string; value_kobo: number | null }[];
    const e = (must(exp, "expenses") ?? []) as { amount_kobo: number }[];
    const r = (must(ratings, "ratings") ?? []) as { stars: number }[];

    const byType = new Map<string, number>();
    for (const x of j) byType.set(x.type, (byType.get(x.type) ?? 0) + (x.value_kobo ?? 0));
    const byClient = new Map<string, number>();
    for (const x of p) {
      const n = x.clients?.name ?? "Unknown client";
      byClient.set(n, (byClient.get(n) ?? 0) + x.total_kobo);
    }
    return {
      revenue: p.reduce((s, x) => s + x.total_kobo, 0),
      expenses: e.reduce((s, x) => s + x.amount_kobo, 0),
      rating: r.length ? r.reduce((s, x) => s + x.stars, 0) / r.length : null,
      ratingCount: r.length,
      byType: [...byType.entries()].sort((a, b) => b[1] - a[1]),
      topClients: [...byClient.entries()].sort((a, b) => b[1] - a[1]).slice(0, 5),
    };
  });

  return (
    <>
      <Stack.Screen options={{ title: "Reports" }} />
      <Screen refreshing={state.refreshing} onRefresh={state.refresh}>
        <DataState state={state} rows={4} panel>
          {(d) => {
            if (d.revenue === 0 && d.expenses === 0 && d.byType.length === 0) {
              return (
                <EmptyState
                  icon={{ ios: "chart.bar.fill", android: "bar_chart", web: "bar_chart" }}
                  title="Nothing to report yet"
                  text="Reports fill in as you book jobs, get paid and record expenses."
                />
              );
            }
            const net = d.revenue - d.expenses;
            const typeMax = Math.max(1, ...d.byType.map(([, v]) => v));
            const clientMax = Math.max(1, ...d.topClients.map(([, v]) => v));
            return (
              <>
                <Text style={st.caption}>All time</Text>
                <Text style={st.netLabel}>Profit after expenses</Text>
                <Text style={[st.net, { color: net >= 0 ? c.accent : c.danger }]} numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.6}>
                  {net < 0 ? "−" : ""}{formatNaira(Math.abs(net))}
                </Text>

                <View style={st.split}>
                  <View style={st.cell}>
                    <Text style={st.cellLabel}>Paid revenue</Text>
                    <Text style={st.cellValue} numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.6}>{formatNaira(d.revenue)}</Text>
                  </View>
                  <View style={st.rule} />
                  <View style={st.cell}>
                    <Text style={st.cellLabel}>Expenses</Text>
                    <Text style={[st.cellValue, { color: c.amber }]} numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.6}>{formatNaira(d.expenses)}</Text>
                  </View>
                  <View style={st.rule} />
                  <View style={st.cell}>
                    <Text style={st.cellLabel}>Rating</Text>
                    <View style={{ flexDirection: "row", alignItems: "center", gap: 4 }}>
                      <SymbolView name={{ ios: "star.fill", android: "star", web: "star" }} tintColor="#F59E0B" size={16} />
                      <Text style={st.cellValue}>{d.rating ? d.rating.toFixed(1) : "—"}</Text>
                    </View>
                    <Text style={st.cellHint}>{d.ratingCount} review{d.ratingCount === 1 ? "" : "s"}</Text>
                  </View>
                </View>

                <FormSection title="Booked value by type of clean">
                  {d.byType.map(([type, v], i) => (
                    <View
                      key={type}
                      style={[st.barRow, i > 0 && { marginTop: 14 }]}
                      accessible
                      accessibilityLabel={`${labelFor(type)}: ${formatNaira(v)}`}
                    >
                      <View style={st.barHead}>
                        <Text style={st.barLabel}>{labelFor(type)}</Text>
                        <Text style={st.barValue}>{formatNaira(v)}</Text>
                      </View>
                      <View style={st.track}>
                        <View style={[st.fill, { width: `${(v / typeMax) * 100}%`, backgroundColor: badgeStyle[type]?.fg ?? c.primary }]} />
                      </View>
                    </View>
                  ))}
                </FormSection>

                {d.topClients.length > 0 ? (
                  <>
                    <SectionLabel title="Top clients" detail="by paid revenue" />
                    {d.topClients.map(([name, v], idx) => (
                      <GroupRow key={name} first={idx === 0} last={idx === d.topClients.length - 1} accessibilityLabel={`${idx + 1}. ${name}, ${formatNaira(v)}`}>
                        <Text style={st.rank}>{idx + 1}</Text>
                        <View style={{ flex: 1, minWidth: 0, gap: 6 }}>
                          <Text style={st.client} numberOfLines={1}>{name}</Text>
                          <View style={st.miniTrack}>
                            <View style={[st.miniFill, { width: `${(v / clientMax) * 100}%` }]} />
                          </View>
                        </View>
                        <Text style={st.amount}>{formatNaira(v)}</Text>
                      </GroupRow>
                    ))}
                  </>
                ) : null}
              </>
            );
          }}
        </DataState>
      </Screen>
    </>
  );
}

const st = StyleSheet.create({
  caption: { fontSize: 13, fontWeight: "700", color: c.muted },
  netLabel: { fontSize: 15, fontWeight: "700", color: c.ink, marginTop: 2 },
  net: { fontSize: 40, fontWeight: "800", letterSpacing: -0.8, fontVariant: ["tabular-nums"], marginBottom: 16 },
  split: { flexDirection: "row", backgroundColor: c.card, borderRadius: 16, borderWidth: 1, borderColor: c.line, marginBottom: 20 },
  cell: { flex: 1, padding: 14 },
  rule: { width: 1, backgroundColor: c.line },
  cellLabel: { fontSize: 13, fontWeight: "600", color: c.muted },
  cellValue: { fontSize: 18, fontWeight: "800", color: c.ink, fontVariant: ["tabular-nums"], marginTop: 2 },
  cellHint: { fontSize: 13, color: c.muted, marginTop: 2 },
  barRow: {},
  barHead: { flexDirection: "row", justifyContent: "space-between", marginBottom: 6 },
  barLabel: { fontSize: 15, fontWeight: "600", color: c.ink },
  barValue: { fontSize: 15, fontWeight: "700", color: c.ink, fontVariant: ["tabular-nums"] },
  track: { height: 10, borderRadius: 5, backgroundColor: c.mutedBg, overflow: "hidden" },
  fill: { height: 10, borderRadius: 5 },
  rank: { width: 22, fontSize: 15, fontWeight: "800", color: c.muted, textAlign: "center" },
  client: { fontSize: 16, fontWeight: "700", color: c.ink },
  miniTrack: { height: 4, borderRadius: 2, backgroundColor: c.mutedBg, overflow: "hidden" },
  miniFill: { height: 4, borderRadius: 2, backgroundColor: c.accent },
  amount: { fontSize: 15, fontWeight: "700", color: c.ink, fontVariant: ["tabular-nums"] },
});

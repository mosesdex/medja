import { useCallback, useState } from "react";
import { View, Text, ScrollView, RefreshControl, Pressable, StyleSheet } from "react-native";
import { useFocusEffect, router } from "expo-router";
import { SafeAreaView } from "react-native-safe-area-context";
import { SymbolView } from "expo-symbols";
import { supabase } from "@/lib/supabase";
import { c } from "@/lib/theme";
import { formatNaira } from "@/lib/money";
import { balanceKobo, outstandingKobo } from "@/features/invoices/balance";
import { GroupRow, ScreenHeader, SectionLabel, StatusText } from "@/components/ui";

interface Inv {
  id: string;
  number: string;
  total_kobo: number;
  deposit_kobo: number;
  status: string;
  created_at: string;
  clients: { name: string } | null;
  payments: { amount_kobo: number; status: string }[] | null;
}

const RECENT = 30;

function Chevron() {
  return <SymbolView name={{ ios: "chevron.right", android: "chevron_right", web: "chevron_right" }} tintColor={c.muted} size={14} weight="semibold" />;
}

export default function MoneyTab() {
  const [invoices, setInvoices] = useState<Inv[]>([]);
  const [draftQuotes, setDraftQuotes] = useState(0);
  const [loaded, setLoaded] = useState(false);
  const [refreshing, setRefreshing] = useState(false);

  const load = useCallback(async () => {
    const [inv, quotes] = await Promise.all([
      supabase
        .from("invoices")
        .select("id, number, total_kobo, deposit_kobo, status, created_at, clients(name), payments(amount_kobo, status)")
        .order("created_at", { ascending: false }),
      supabase.from("quotes").select("id", { count: "exact", head: true }).eq("status", "draft"),
    ]);
    setInvoices((inv.data as unknown as Inv[]) ?? []);
    setDraftQuotes(quotes.count ?? 0);
    setLoaded(true);
  }, []);
  useFocusEffect(useCallback(() => { load(); }, [load]));

  const monthStart = new Date();
  monthStart.setDate(1);
  monthStart.setHours(0, 0, 0, 0);
  const unpaid = invoices.filter((i) => i.status !== "paid");
  const outstanding = outstandingKobo(unpaid);
  const collectedMonth = invoices
    .filter((i) => i.status === "paid" && new Date(i.created_at) >= monthStart)
    .reduce((s, i) => s + i.total_kobo, 0);
  const recent = invoices.slice(0, RECENT);
  const monthName = monthStart.toLocaleDateString("en-NG", { month: "long" });

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: c.bg }} edges={["top"]}>
      <ScreenHeader title="Money" action={{ label: "New invoice", onPress: () => router.push("/invoices/new") }} />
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
        {/* Same money panel as Home: what's owed leads and opens Receivables */}
        <View style={st.panel}>
          <Pressable
            onPress={() => router.push("/receivables")}
            accessibilityRole="button"
            accessibilityLabel={`Outstanding ${formatNaira(outstanding)}, ${unpaid.length} unpaid invoices. Open receivables`}
            style={({ pressed }) => [st.owed, pressed && { backgroundColor: c.mutedBg }]}
          >
            <View style={{ flex: 1 }}>
              <Text style={st.panelLabel}>Outstanding</Text>
              <Text style={st.owedValue} numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.6}>
                {formatNaira(outstanding)}
              </Text>
              <Text style={st.panelHint}>
                {unpaid.length === 0 ? "Everyone has paid" : `${unpaid.length} unpaid invoice${unpaid.length === 1 ? "" : "s"} · see who owes`}
              </Text>
            </View>
            <Chevron />
          </Pressable>
          <View style={st.split}>
            <View style={st.splitCell}>
              <Text style={st.panelLabel}>Collected in {monthName}</Text>
              <Text style={[st.splitValue, { color: collectedMonth > 0 ? c.accent : c.ink }]} numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.6}>
                {formatNaira(collectedMonth)}
              </Text>
            </View>
            <View style={st.splitRule} />
            <Pressable
              onPress={() => router.push("/quotes")}
              accessibilityRole="button"
              accessibilityLabel={`Quotes, ${draftQuotes} drafts`}
              style={({ pressed }) => [st.splitCell, st.splitLink, pressed && { backgroundColor: c.mutedBg }]}
            >
              <View style={{ flex: 1 }}>
                <Text style={st.panelLabel}>Quotes</Text>
                <Text style={st.splitValue}>{draftQuotes} draft{draftQuotes === 1 ? "" : "s"}</Text>
              </View>
              <Chevron />
            </Pressable>
          </View>
        </View>

        {!loaded ? null : recent.length === 0 ? (
          <View style={st.empty}>
            <SymbolView name={{ ios: "doc.text", android: "description", web: "description" }} tintColor={c.primary} size={28} />
            <Text style={st.emptyTitle}>No invoices yet</Text>
            <Text style={st.emptyText}>Finish a job and bill it, or create an invoice here. Payments show up as they come in.</Text>
            <Pressable
              onPress={() => router.push("/invoices/new")}
              accessibilityRole="button"
              style={({ pressed }) => [st.emptyBtn, pressed && { opacity: 0.7 }]}
            >
              <Text style={st.emptyBtnText}>Create an invoice</Text>
            </Pressable>
          </View>
        ) : (
          <>
            <SectionLabel title="Recent invoices" detail={invoices.length > RECENT ? `Latest ${RECENT} of ${invoices.length}` : undefined} />
            {recent.map((i, idx) => {
              const balance = balanceKobo(i);
              const date = new Date(i.created_at).toLocaleDateString("en-NG", { day: "numeric", month: "short" });
              return (
                <GroupRow
                  key={i.id}
                  first={idx === 0}
                  last={idx === recent.length - 1}
                  onPress={() => router.push(`/invoices/${i.id}`)}
                  accessibilityLabel={`${i.number}, ${i.clients?.name ?? "Client"}, ${formatNaira(i.total_kobo)}, ${i.status.replace("_", " ")}`}
                >
                  <View style={{ flex: 1, minWidth: 0 }}>
                    <Text style={st.client} numberOfLines={1}>{i.clients?.name ?? "Client"}</Text>
                    <Text style={st.meta} numberOfLines={1}>{i.number} · {date}</Text>
                  </View>
                  <View style={st.right}>
                    <Text style={st.amount}>{formatNaira(i.total_kobo)}</Text>
                    {i.status !== "paid" && balance > 0 && balance < i.total_kobo ? (
                      <Text style={st.due}>{formatNaira(balance)} due</Text>
                    ) : (
                      <StatusText value={i.status} />
                    )}
                  </View>
                </GroupRow>
              );
            })}
          </>
        )}
      </ScrollView>
    </SafeAreaView>
  );
}

const st = StyleSheet.create({
  wrap: { paddingHorizontal: 16, paddingBottom: 40 },

  panel: {
    backgroundColor: c.card, borderRadius: 16, borderWidth: 1, borderColor: c.line,
    overflow: "hidden", marginBottom: 8,
  },
  owed: { flexDirection: "row", alignItems: "center", gap: 12, padding: 16 },
  panelLabel: { fontSize: 13, fontWeight: "600", color: c.muted },
  owedValue: { fontSize: 34, fontWeight: "800", color: c.amber, fontVariant: ["tabular-nums"], letterSpacing: -0.5, marginTop: 2 },
  panelHint: { fontSize: 13, color: c.muted, marginTop: 2 },
  split: { flexDirection: "row", borderTopWidth: 1, borderTopColor: c.line },
  splitCell: { flex: 1, paddingHorizontal: 16, paddingVertical: 12 },
  splitLink: { flexDirection: "row", alignItems: "center", gap: 8 },
  splitRule: { width: 1, backgroundColor: c.line },
  splitValue: { fontSize: 19, fontWeight: "700", color: c.ink, fontVariant: ["tabular-nums"], marginTop: 2 },

  client: { fontSize: 16, fontWeight: "700", color: c.ink },
  meta: { fontSize: 13, color: c.muted, marginTop: 2, fontVariant: ["tabular-nums"] },
  right: { alignItems: "flex-end", gap: 3 },
  amount: { fontSize: 15, fontWeight: "700", color: c.ink, fontVariant: ["tabular-nums"] },
  due: { fontSize: 12, fontWeight: "700", color: c.danger, fontVariant: ["tabular-nums"] },

  empty: {
    alignItems: "center", backgroundColor: c.card, borderRadius: 16, borderWidth: 1, borderColor: c.line,
    paddingVertical: 28, paddingHorizontal: 24, gap: 6, marginTop: 20,
  },
  emptyTitle: { fontSize: 16, fontWeight: "700", color: c.ink, marginTop: 4 },
  emptyText: { fontSize: 14, color: c.muted, textAlign: "center", lineHeight: 20 },
  emptyBtn: { marginTop: 8, minHeight: 44, paddingHorizontal: 18, borderRadius: 22, backgroundColor: c.primarySoft, justifyContent: "center" },
  emptyBtnText: { color: c.primary, fontWeight: "700", fontSize: 15 },
});

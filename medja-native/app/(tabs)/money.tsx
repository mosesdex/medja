import { View, Text, ScrollView, RefreshControl, StyleSheet } from "react-native";
import { router } from "expo-router";
import { SafeAreaView } from "react-native-safe-area-context";
import { supabase } from "@/lib/supabase";
import { useLoad, must } from "@/lib/useLoad";
import { c, labelFor } from "@/lib/theme";
import { formatNaira } from "@/lib/money";
import { balanceKobo, outstandingKobo } from "@/features/invoices/balance";
import { DataState, EmptyState, GroupRow, MoneyPanel, ScreenHeader, SectionLabel, StatusText } from "@/components/ui";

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

export default function MoneyTab() {
  const state = useLoad(async () => {
    const [inv, quotes] = await Promise.all([
      supabase
        .from("invoices")
        .select("id, number, total_kobo, deposit_kobo, status, created_at, clients(name), payments(amount_kobo, status)")
        .order("created_at", { ascending: false }),
      supabase.from("quotes").select("id", { count: "exact", head: true }).eq("status", "draft"),
    ]);
    return { invoices: (must(inv, "invoices") ?? []) as unknown as Inv[], draftQuotes: quotes.count ?? 0 };
  });

  const monthStart = new Date();
  monthStart.setDate(1);
  monthStart.setHours(0, 0, 0, 0);
  const monthName = monthStart.toLocaleDateString("en-NG", { month: "long" });

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: c.bg }} edges={["top"]}>
      <ScreenHeader title="Money" action={{ label: "New invoice", onPress: () => router.push("/invoices/new") }} />
      <ScrollView
        contentContainerStyle={st.wrap}
        refreshControl={<RefreshControl refreshing={state.refreshing} tintColor={c.primary} onRefresh={state.refresh} />}
      >
        <DataState state={state} rows={6} panel>
          {({ invoices, draftQuotes }) => {
            const unpaid = invoices.filter((i) => i.status !== "paid");
            const collected = invoices
              .filter((i) => i.status === "paid" && new Date(i.created_at) >= monthStart)
              .reduce((s, i) => s + i.total_kobo, 0);
            const recent = invoices.slice(0, RECENT);
            return (
              <>
                <MoneyPanel
                  outstanding={formatNaira(outstandingKobo(unpaid))}
                  hint={unpaid.length === 0 ? "Everyone has paid" : `${unpaid.length} unpaid invoice${unpaid.length === 1 ? "" : "s"} · see who owes`}
                  onOpen={() => router.push("/receivables")}
                  left={{ label: `Collected in ${monthName}`, value: formatNaira(collected), positive: collected > 0 }}
                  right={{ label: "Quotes", value: `${draftQuotes} draft${draftQuotes === 1 ? "" : "s"}`, onPress: () => router.push("/quotes") }}
                />
                {recent.length === 0 ? (
                  <View style={{ marginTop: 20 }}>
                    <EmptyState
                      icon={{ ios: "doc.text", android: "description", web: "description" }}
                      title="No invoices yet"
                      text="Finish a job and bill it, or create an invoice here. Payments show up as they come in."
                      action={{ label: "Create an invoice", onPress: () => router.push("/invoices/new") }}
                    />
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
                          accessibilityLabel={`${i.number}, ${i.clients?.name ?? "Client"}, ${formatNaira(i.total_kobo)}, ${labelFor(i.status)}`}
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
              </>
            );
          }}
        </DataState>
      </ScrollView>
    </SafeAreaView>
  );
}

const st = StyleSheet.create({
  wrap: { paddingHorizontal: 16, paddingBottom: 40 },
  client: { fontSize: 16, fontWeight: "700", color: c.ink },
  meta: { fontSize: 13, color: c.muted, marginTop: 2, fontVariant: ["tabular-nums"] },
  right: { alignItems: "flex-end", gap: 3 },
  amount: { fontSize: 15, fontWeight: "700", color: c.ink, fontVariant: ["tabular-nums"] },
  due: { fontSize: 12, fontWeight: "700", color: c.danger, fontVariant: ["tabular-nums"] },
});

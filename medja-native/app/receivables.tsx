import { View, Text, Linking, Pressable, StyleSheet } from "react-native";
import { Stack, router } from "expo-router";
import { SymbolView } from "expo-symbols";
import { supabase } from "@/lib/supabase";
import { useLoad, must } from "@/lib/useLoad";
import { c } from "@/lib/theme";
import { formatNaira } from "@/lib/money";
import { waLink } from "@/lib/whatsapp";
import { balanceKobo } from "@/features/invoices/balance";
import { agingBucket, AGING_LABELS, type AgingBucket } from "@/features/invoices/aging";
import { DataState, EmptyState, GroupRow, Screen, SectionLabel } from "@/components/ui";

const ORDER: AgingBucket[] = ["60+", "31-60", "1-30", "current"];
const TONE: Record<AgingBucket, string> = { "60+": c.danger, "31-60": c.danger, "1-30": c.amber, current: c.muted };

interface Row { id: string; number: string; clientName: string; phone: string | null; balance: number; bucket: AgingBucket }

export default function Receivables() {
  const state = useLoad(async () => {
    const data = must(
      await supabase
        .from("invoices")
        .select("id, number, total_kobo, deposit_kobo, due_at, clients(name, phone), payments(amount_kobo, status)")
        .neq("status", "paid")
        .order("due_at", { ascending: true }),
      "unpaid invoices",
    ) as unknown as {
      id: string; number: string; total_kobo: number; deposit_kobo: number; due_at: string | null;
      clients: { name: string; phone: string | null } | null;
      payments: { amount_kobo: number; status: string }[] | null;
    }[];
    const now = new Date();
    return (data ?? [])
      .map((i): Row => ({
        id: i.id, number: i.number,
        clientName: i.clients?.name ?? "Client", phone: i.clients?.phone ?? null,
        balance: balanceKobo(i), bucket: agingBucket(i.due_at, now),
      }))
      .filter((r) => r.balance > 0);
  });

  return (
    <>
      <Stack.Screen options={{ title: "Receivables" }} />
      <Screen refreshing={state.refreshing} onRefresh={state.refresh}>
        <DataState state={state} rows={5}>
          {(rows) => {
            if (rows.length === 0) {
              return (
                <EmptyState
                  icon={{ ios: "checkmark.seal.fill", android: "verified", web: "verified" }}
                  title="Nobody owes you"
                  text="Every invoice is paid. Unpaid invoices appear here, oldest debt first."
                />
              );
            }
            const sum: Record<AgingBucket, number> = { current: 0, "1-30": 0, "31-60": 0, "60+": 0 };
            for (const r of rows) sum[r.bucket] += r.balance;
            const total = rows.reduce((s, r) => s + r.balance, 0);
            const overdue = total - sum.current;
            return (
              <>
                <Text style={st.label}>Owed to you</Text>
                <Text style={st.total} numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.6}>{formatNaira(total)}</Text>
                <Text style={st.sub}>
                  {overdue > 0 ? `${formatNaira(overdue)} is overdue` : "Nothing overdue yet"} · {rows.length} invoice{rows.length === 1 ? "" : "s"}
                </Text>

                {/* Age bar: how much of what's owed is how late. */}
                <View style={st.bar} accessibilityLabel={ORDER.filter((b) => sum[b] > 0).map((b) => `${AGING_LABELS[b]}: ${formatNaira(sum[b])}`).join(", ")}>
                  {ORDER.filter((b) => sum[b] > 0).map((b) => (
                    <View key={b} style={{ flex: sum[b], backgroundColor: TONE[b], opacity: b === "31-60" ? 0.7 : 1 }} />
                  ))}
                </View>

                {ORDER.filter((b) => rows.some((r) => r.bucket === b)).map((b) => {
                  const group = rows.filter((r) => r.bucket === b);
                  return (
                    <View key={b}>
                      <SectionLabel title={b === "current" ? "Not yet due" : `${AGING_LABELS[b]} late`} detail={formatNaira(sum[b])} />
                      {group.map((r, idx) => {
                        const wa = r.phone
                          ? waLink(r.phone, `Hello ${r.clientName}, a reminder that invoice ${r.number} has ${formatNaira(r.balance)} outstanding. Thank you.`)
                          : null;
                        return (
                          <GroupRow
                            key={r.id}
                            first={idx === 0}
                            last={idx === group.length - 1}
                            onPress={() => router.push(`/invoices/${r.id}`)}
                            accessibilityLabel={`${r.clientName}, ${r.number}, ${formatNaira(r.balance)} owed`}
                          >
                            <View style={{ flex: 1, minWidth: 0 }}>
                              <Text style={st.name} numberOfLines={1}>{r.clientName}</Text>
                              <Text style={st.meta}>{r.number}</Text>
                            </View>
                            <Text style={[st.amount, { color: TONE[b] === c.muted ? c.ink : TONE[b] }]}>{formatNaira(r.balance)}</Text>
                            {wa ? (
                              <Pressable
                                onPress={() => Linking.openURL(wa)}
                                accessibilityRole="button"
                                accessibilityLabel={`Remind ${r.clientName} on WhatsApp`}
                                hitSlop={6}
                                style={({ pressed }) => [st.remind, pressed && { backgroundColor: c.primarySoft }]}
                              >
                                <SymbolView name={{ ios: "bell.fill", android: "notifications", web: "notifications" }} tintColor={c.primary} size={16} />
                              </Pressable>
                            ) : null}
                          </GroupRow>
                        );
                      })}
                    </View>
                  );
                })}
              </>
            );
          }}
        </DataState>
      </Screen>
    </>
  );
}

const st = StyleSheet.create({
  label: { fontSize: 15, fontWeight: "700", color: c.muted },
  total: { fontSize: 40, fontWeight: "800", color: c.amber, letterSpacing: -0.8, fontVariant: ["tabular-nums"] },
  sub: { fontSize: 14, color: c.muted, marginBottom: 16 },
  bar: { flexDirection: "row", height: 10, borderRadius: 5, overflow: "hidden", gap: 2, backgroundColor: c.mutedBg },
  name: { fontSize: 16, fontWeight: "700", color: c.ink },
  meta: { fontSize: 13, color: c.muted, marginTop: 2 },
  amount: { fontSize: 15, fontWeight: "800", fontVariant: ["tabular-nums"] },
  remind: { width: 40, height: 40, borderRadius: 20, alignItems: "center", justifyContent: "center", borderWidth: 1, borderColor: c.line },
});

import { View, Text, StyleSheet } from "react-native";
import { Stack, router } from "expo-router";
import { supabase } from "@/lib/supabase";
import { useLoad, must } from "@/lib/useLoad";
import { c, labelFor } from "@/lib/theme";
import { formatNaira } from "@/lib/money";
import { DataState, EmptyState, GroupRow, HeaderButton, Screen, SectionLabel, StatusText } from "@/components/ui";

interface Quote { id: string; total_kobo: number; status: string; created_at: string; clients: { name: string } | null }

export default function Quotes() {
  const state = useLoad(async () =>
    (must(
      await supabase.from("quotes").select("id, total_kobo, status, created_at, clients(name)").order("created_at", { ascending: false }).limit(100),
      "quotes",
    ) ?? []) as unknown as Quote[],
  );

  const renderGroup = (title: string, list: Quote[]) =>
    list.length === 0 ? null : (
      <View key={title}>
        <SectionLabel title={title} detail={formatNaira(list.reduce((s, q) => s + q.total_kobo, 0))} />
        {list.map((q, idx) => (
          <GroupRow
            key={q.id}
            first={idx === 0}
            last={idx === list.length - 1}
            onPress={() => router.push(`/quotes/${q.id}`)}
            accessibilityLabel={`${q.clients?.name ?? "Client"}, ${formatNaira(q.total_kobo)}, ${labelFor(q.status)}`}
          >
            <View style={{ flex: 1, minWidth: 0 }}>
              <Text style={st.name} numberOfLines={1}>{q.clients?.name ?? "Client"}</Text>
              <Text style={st.meta}>{new Date(q.created_at).toLocaleDateString("en-NG", { day: "numeric", month: "short", year: "numeric" })}</Text>
            </View>
            <View style={{ alignItems: "flex-end", gap: 3 }}>
              <Text style={st.amount}>{formatNaira(q.total_kobo)}</Text>
              <StatusText value={q.status} />
            </View>
          </GroupRow>
        ))}
      </View>
    );

  return (
    <>
      <Stack.Screen
        options={{
          title: "Quotes",
          headerRight: () => <HeaderButton label="New" icon={{ ios: "plus", android: "add", web: "add" }} onPress={() => router.push("/quotes/new")} />,
        }}
      />
      <Screen refreshing={state.refreshing} onRefresh={state.refresh}>
        <DataState state={state} rows={5}>
          {(quotes) =>
            quotes.length === 0 ? (
              <EmptyState
                icon={{ ios: "doc.text", android: "request_quote", web: "request_quote" }}
                title="No quotes yet"
                text="Price a job from your templates, send it on WhatsApp, and turn it into an invoice when the client agrees."
                action={{ label: "Write a quote", onPress: () => router.push("/quotes/new") }}
              />
            ) : (
              <>
                {renderGroup("Waiting on the client", quotes.filter((q) => q.status !== "invoiced"))}
                {renderGroup("Turned into invoices", quotes.filter((q) => q.status === "invoiced"))}
              </>
            )
          }
        </DataState>
      </Screen>
    </>
  );
}

const st = StyleSheet.create({
  name: { fontSize: 16, fontWeight: "700", color: c.ink },
  meta: { fontSize: 13, color: c.muted, marginTop: 2 },
  amount: { fontSize: 15, fontWeight: "700", color: c.ink, fontVariant: ["tabular-nums"] },
});

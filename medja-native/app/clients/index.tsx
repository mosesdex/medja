import { useMemo, useState } from "react";
import { View, Text, TextInput, StyleSheet } from "react-native";
import { Stack, router } from "expo-router";
import { SymbolView } from "expo-symbols";
import { supabase } from "@/lib/supabase";
import { useLoad, must } from "@/lib/useLoad";
import { c, labelFor } from "@/lib/theme";
import { DataState, EmptyState, GroupRow, HeaderButton, Screen, SectionLabel, StatusText } from "@/components/ui";

interface Client { id: string; name: string; phone: string | null; kind: string | null }

export default function ClientList() {
  const [q, setQ] = useState("");
  const state = useLoad(async () =>
    must(await supabase.from("clients").select("id, name, phone, kind").order("name"), "clients") as Client[],
  );

  const shown = useMemo(() => {
    const needle = q.trim().toLowerCase();
    const all = state.data ?? [];
    return needle ? all.filter((x) => `${x.name} ${x.phone ?? ""}`.toLowerCase().includes(needle)) : all;
  }, [q, state.data]);

  return (
    <>
      <Stack.Screen
        options={{
          title: "Clients",
          headerRight: () => (
            <HeaderButton label="Add" icon={{ ios: "plus", android: "add", web: "add" }} onPress={() => router.push("/clients/new")} />
          ),
        }}
      />
      <Screen refreshing={state.refreshing} onRefresh={state.refresh}>
        <DataState state={state} rows={6}>
          {(clients) =>
            clients.length === 0 ? (
              <EmptyState
                icon={{ ios: "person.crop.circle.badge.plus", android: "person_add", web: "person_add" }}
                title="No clients yet"
                text="Add the homes and businesses you clean for. You'll pick them when booking jobs and sending invoices."
                action={{ label: "Add a client", onPress: () => router.push("/clients/new") }}
              />
            ) : (
              <>
                <View style={st.search}>
                  <SymbolView name={{ ios: "magnifyingglass", android: "search", web: "search" }} tintColor={c.muted} size={16} />
                  <TextInput
                    value={q}
                    onChangeText={setQ}
                    placeholder="Search name or phone"
                    placeholderTextColor={c.muted}
                    accessibilityLabel="Search clients"
                    autoCorrect={false}
                    clearButtonMode="while-editing"
                    style={st.searchInput}
                  />
                </View>
                <SectionLabel title={q ? "Results" : "All clients"} detail={`${shown.length}`} />
                {shown.length === 0 ? (
                  <Text style={st.none}>No client matches “{q}”.</Text>
                ) : (
                  shown.map((x, idx) => (
                    <GroupRow
                      key={x.id}
                      first={idx === 0}
                      last={idx === shown.length - 1}
                      onPress={() => router.push(`/clients/${x.id}`)}
                      accessibilityLabel={`${x.name}${x.kind ? `, ${labelFor(x.kind)}` : ""}`}
                    >
                      <View style={{ flex: 1, minWidth: 0 }}>
                        <Text style={st.name} numberOfLines={1}>{x.name}</Text>
                        <Text style={st.meta} numberOfLines={1}>{x.phone ?? "No phone saved"}</Text>
                      </View>
                      {x.kind ? <StatusText value={x.kind} /> : null}
                    </GroupRow>
                  ))
                )}
              </>
            )
          }
        </DataState>
      </Screen>
    </>
  );
}

const st = StyleSheet.create({
  search: {
    flexDirection: "row", alignItems: "center", gap: 8, minHeight: 44, paddingHorizontal: 12,
    borderRadius: 12, backgroundColor: c.mutedBg,
  },
  searchInput: { flex: 1, fontSize: 16, color: c.ink, paddingVertical: 10 },
  name: { fontSize: 16, fontWeight: "700", color: c.ink },
  meta: { fontSize: 13, color: c.muted, marginTop: 2, fontVariant: ["tabular-nums"] },
  none: { fontSize: 15, color: c.muted, paddingVertical: 12 },
});

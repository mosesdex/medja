import { View, Text, ScrollView, StyleSheet } from "react-native";
import { router, type Href } from "expo-router";
import { SafeAreaView } from "react-native-safe-area-context";
import { SymbolView, type SymbolViewProps } from "expo-symbols";
import { useAuth } from "@/lib/auth";
import { c, labelFor } from "@/lib/theme";
import { Avatar, GroupRow, ScreenHeader, SectionLabel, confirm } from "@/components/ui";

interface Item { title: string; hint: string; href: Href; icon: SymbolViewProps["name"]; tint: string }

const GROUPS: { title: string; items: Item[] }[] = [
  {
    title: "People",
    items: [
      { title: "Staff", hint: "Cleaners, vetting and documents", href: "/staff", icon: { ios: "person.2.fill", android: "group", web: "group" }, tint: c.primary },
      { title: "Clients", hint: "Homes and businesses you clean for", href: "/clients", icon: { ios: "house.fill", android: "home", web: "home" }, tint: c.violet },
    ],
  },
  {
    title: "Money",
    items: [
      { title: "Receivables", hint: "Who owes you, by how late", href: "/receivables", icon: { ios: "clock.badge.exclamationmark.fill", android: "schedule", web: "schedule" }, tint: c.amber },
      { title: "Quotes", hint: "Price jobs and turn them into invoices", href: "/quotes", icon: { ios: "doc.text.fill", android: "request_quote", web: "request_quote" }, tint: c.primary },
      { title: "Reports", hint: "Revenue, top clients and ratings", href: "/reports", icon: { ios: "chart.bar.fill", android: "bar_chart", web: "bar_chart" }, tint: c.accent },
    ],
  },
];

export default function More() {
  const { member, session, signOut } = useAuth();

  async function onSignOut() {
    const ok = await confirm({
      title: "Sign out?",
      message: "You'll need a new code from your email to sign back in.",
      confirmLabel: "Sign out",
      destructive: true,
    });
    if (ok) await signOut();
  }

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: c.bg }} edges={["top"]}>
      <ScreenHeader title="More" />
      <ScrollView contentContainerStyle={st.wrap}>
        {member ? (
          <View style={st.account}>
            <Avatar name={member.name} />
            <View style={{ flex: 1, minWidth: 0 }}>
              <Text style={st.accountName} numberOfLines={1}>{member.name}</Text>
              <Text style={st.accountMeta} numberOfLines={1}>
                {labelFor(member.role)}{session?.user.email ? ` · ${session.user.email}` : ""}
              </Text>
            </View>
          </View>
        ) : null}

        {GROUPS.map((g) => (
          <View key={g.title}>
            <SectionLabel title={g.title} />
            {g.items.map((it, idx) => (
              <GroupRow
                key={it.title}
                first={idx === 0}
                last={idx === g.items.length - 1}
                onPress={() => router.push(it.href)}
                accessibilityLabel={`${it.title}. ${it.hint}`}
              >
                <View style={[st.icon, { backgroundColor: it.tint }]}>
                  <SymbolView name={it.icon} tintColor={c.white} size={16} />
                </View>
                <View style={{ flex: 1, minWidth: 0 }}>
                  <Text style={st.title}>{it.title}</Text>
                  <Text style={st.hint} numberOfLines={1}>{it.hint}</Text>
                </View>
                <SymbolView name={{ ios: "chevron.right", android: "chevron_right", web: "chevron_right" }} tintColor="#94A3B8" size={14} weight="semibold" />
              </GroupRow>
            ))}
          </View>
        ))}

        <View style={{ marginTop: 28 }}>
          <GroupRow first last onPress={onSignOut} accessibilityLabel="Sign out">
            <Text style={st.signOut}>Sign out</Text>
          </GroupRow>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const st = StyleSheet.create({
  wrap: { paddingHorizontal: 16, paddingBottom: 40 },
  account: {
    flexDirection: "row", alignItems: "center", gap: 12, padding: 14,
    backgroundColor: c.card, borderRadius: 16, borderWidth: 1, borderColor: c.line,
  },
  accountName: { fontSize: 17, fontWeight: "800", color: c.ink },
  accountMeta: { fontSize: 13, color: c.muted, marginTop: 2 },
  icon: { width: 32, height: 32, borderRadius: 8, alignItems: "center", justifyContent: "center" },
  title: { fontSize: 16, fontWeight: "700", color: c.ink },
  hint: { fontSize: 13, color: c.muted, marginTop: 2 },
  signOut: { flex: 1, textAlign: "center", fontSize: 16, fontWeight: "700", color: c.danger },
});

import { View, Text, Pressable, StyleSheet } from "react-native";
import { router, type Href } from "expo-router";
import { SafeAreaView } from "react-native-safe-area-context";
import { useAuth } from "@/lib/auth";
import { c } from "@/lib/theme";
import { Card, H1, Muted } from "@/components/ui";

const LINKS: { title: string; hint: string; href: Href }[] = [
  { title: "Staff", hint: "Cleaners, supervisors and their documents", href: "/(tabs)/staff" },
  { title: "Clients", hint: "Homes and businesses you clean for", href: "/(tabs)/clients" },
  { title: "Reports", hint: "Revenue, top clients and ratings", href: "/reports" },
];

export default function More() {
  const { member, signOut } = useAuth();

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: c.bg }} edges={["top"]}>
      <View style={st.head}>
        <H1>More</H1>
        {member ? <Muted>{member.name}</Muted> : null}
      </View>
      <View style={{ paddingHorizontal: 16, gap: 8 }}>
        {LINKS.map((l) => (
          <Pressable key={l.title} onPress={() => router.push(l.href)}>
            <Card style={st.row}>
              <View style={{ flex: 1 }}>
                <Text style={st.title}>{l.title}</Text>
                <Muted>{l.hint}</Muted>
              </View>
              <Text style={st.chev}>›</Text>
            </Card>
          </Pressable>
        ))}
        <Pressable onPress={signOut} style={{ marginTop: 16 }}>
          <Card style={st.row}>
            <Text style={[st.title, { color: c.danger }]}>Sign out</Text>
          </Card>
        </Pressable>
      </View>
    </SafeAreaView>
  );
}

const st = StyleSheet.create({
  head: { paddingHorizontal: 16, paddingTop: 12, paddingBottom: 16 },
  row: { flexDirection: "row", alignItems: "center", gap: 10 },
  title: { fontSize: 16, fontWeight: "700", color: c.ink },
  chev: { fontSize: 24, color: c.muted },
});

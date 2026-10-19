import { View, Text, ScrollView, StyleSheet } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { supabase } from "@/lib/supabase";
import { useAuth } from "@/lib/auth";
import { useLoad, must } from "@/lib/useLoad";
import { c, labelFor } from "@/lib/theme";
import { Avatar, DataState, DetailRow, FormSection, GroupRow, ScreenHeader, statusColor, confirm } from "@/components/ui";

interface Me { name: string; role_title: string | null; phone: string | null; vetting_status: string }

export default function CleanerProfile() {
  const { member, session, signOut } = useAuth();
  const state = useLoad(async () => ({
    me: must(
      await supabase.from("staff_profiles").select("name, role_title, phone, vetting_status").eq("user_id", member?.userId ?? "").maybeSingle(),
      "your profile",
    ) as Me | null,
  }));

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
      <ScreenHeader title="Profile" />
      <ScrollView contentContainerStyle={st.wrap}>
        <DataState state={state} rows={2}>
          {({ me }) => (
            <>
              <View style={st.hero}>
                <Avatar name={me?.name ?? member?.name ?? "?"} />
                <View style={{ flex: 1, minWidth: 0 }}>
                  <Text style={st.name} numberOfLines={1}>{me?.name ?? member?.name}</Text>
                  <Text style={st.meta} numberOfLines={1}>{me?.role_title ?? "Cleaner"}</Text>
                </View>
              </View>
              <FormSection title="Details">
                <DetailRow label="Phone" value={me?.phone ?? "Not saved"} />
                <DetailRow label="Email" value={session?.user.email ?? "—"} />
                <DetailRow
                  label="Vetting"
                  last
                  value={me?.vetting_status ? <Text style={[st.status, { color: statusColor(me.vetting_status) }]}>{labelFor(me.vetting_status)}</Text> : "Not on record"}
                />
              </FormSection>
              <Text style={st.help}>To change your details, ask your supervisor.</Text>
            </>
          )}
        </DataState>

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
  hero: { flexDirection: "row", alignItems: "center", gap: 12, marginBottom: 20 },
  name: { fontSize: 22, fontWeight: "800", color: c.ink },
  meta: { fontSize: 14, color: c.muted, marginTop: 2 },
  status: { fontSize: 15, fontWeight: "800" },
  help: { fontSize: 14, color: c.muted },
  signOut: { flex: 1, textAlign: "center", fontSize: 16, fontWeight: "700", color: c.danger },
});

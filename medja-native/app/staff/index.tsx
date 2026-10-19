import { View, Text, StyleSheet } from "react-native";
import { Stack, router } from "expo-router";
import { supabase } from "@/lib/supabase";
import { useLoad, must } from "@/lib/useLoad";
import { c, labelFor } from "@/lib/theme";
import { Avatar, DataState, EmptyState, GroupRow, HeaderButton, Screen, SectionLabel, StatusText } from "@/components/ui";

interface Staff { id: string; name: string; role_title: string | null; vetting_status: string }

export default function StaffList() {
  const state = useLoad(async () =>
    must(await supabase.from("staff_profiles").select("id, name, role_title, vetting_status").order("name"), "staff") as Staff[],
  );

  return (
    <>
      <Stack.Screen
        options={{
          title: "Staff",
          headerRight: () => (
            <HeaderButton label="Add" icon={{ ios: "plus", android: "add", web: "add" }} onPress={() => router.push("/staff/new")} />
          ),
        }}
      />
      <Screen refreshing={state.refreshing} onRefresh={state.refresh}>
        <DataState state={state} rows={5}>
          {(staff) =>
            staff.length === 0 ? (
              <EmptyState
                icon={{ ios: "person.2.badge.plus", android: "group_add", web: "group_add" }}
                title="No staff yet"
                text="Add your cleaners and supervisors. Clients see a verified profile before each visit."
                action={{ label: "Add staff", onPress: () => router.push("/staff/new") }}
              />
            ) : (
              <>
                <SectionLabel
                  title="Team"
                  detail={`${staff.filter((s) => s.vetting_status === "vetted").length} of ${staff.length} vetted`}
                />
                {staff.map((s, idx) => (
                  <GroupRow
                    key={s.id}
                    first={idx === 0}
                    last={idx === staff.length - 1}
                    onPress={() => router.push(`/staff/${s.id}`)}
                    accessibilityLabel={`${s.name}, ${s.role_title ?? "staff"}, ${labelFor(s.vetting_status)}`}
                  >
                    <Avatar name={s.name} tone={s.vetting_status === "vetted" ? "primary" : "muted"} />
                    <View style={{ flex: 1, minWidth: 0 }}>
                      <Text style={st.name} numberOfLines={1}>{s.name}</Text>
                      <Text style={st.meta} numberOfLines={1}>{s.role_title ?? "Staff"}</Text>
                    </View>
                    <StatusText value={s.vetting_status} />
                  </GroupRow>
                ))}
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
});

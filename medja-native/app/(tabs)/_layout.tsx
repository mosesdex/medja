import { Tabs, Redirect } from "expo-router";
import { View, ActivityIndicator, type ColorValue } from "react-native";
import { SymbolView, type SymbolViewProps } from "expo-symbols";
import { useAuth } from "@/lib/auth";
import { c } from "@/lib/theme";

/** Tab icon: SF Symbol on iOS, Material Symbol on Android/web. */
function tabIcon(name: SymbolViewProps["name"]) {
  return ({ color, size }: { color: ColorValue; size: number }) => (
    <SymbolView name={name} tintColor={color} size={size} />
  );
}

export default function TabsLayout() {
  const { loading, session, member } = useAuth();
  if (loading) {
    return (
      <View style={{ flex: 1, alignItems: "center", justifyContent: "center", backgroundColor: c.bg }}>
        <ActivityIndicator color={c.primary} />
      </View>
    );
  }
  if (!session) return <Redirect href="/login" />;
  if (!member) return <Redirect href="/onboarding" />;
  if (member.role === "cleaner") return <Redirect href="/cleaner" />;

  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarActiveTintColor: c.primary,
        tabBarInactiveTintColor: c.muted,
        tabBarStyle: { borderTopColor: c.line },
      }}
    >
      <Tabs.Screen
        name="index"
        options={{ title: "Home", tabBarIcon: tabIcon({ ios: "house.fill", android: "home", web: "home" }) }}
      />
      <Tabs.Screen
        name="jobs"
        options={{
          title: "Jobs",
          tabBarIcon: tabIcon({ ios: "calendar", android: "calendar_month", web: "calendar_month" }),
        }}
      />
      <Tabs.Screen
        name="money"
        options={{
          title: "Money",
          tabBarIcon: tabIcon({ ios: "banknote.fill", android: "payments", web: "payments" }),
        }}
      />
      <Tabs.Screen
        name="more"
        options={{
          title: "More",
          tabBarIcon: tabIcon({ ios: "ellipsis.circle.fill", android: "more_horiz", web: "more_horiz" }),
        }}
      />
      {/* Reached from More; kept in the tab group so the bar stays visible. */}
      <Tabs.Screen name="staff" options={{ title: "Staff", href: null }} />
      <Tabs.Screen name="clients" options={{ title: "Clients", href: null }} />
    </Tabs>
  );
}

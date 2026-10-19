import { Tabs, Redirect } from "expo-router";
import { View, ActivityIndicator, type ColorValue } from "react-native";
import { SymbolView, type SymbolViewProps } from "expo-symbols";
import { useAuth } from "@/lib/auth";
import { c } from "@/lib/theme";

function tabIcon(name: SymbolViewProps["name"]) {
  return ({ color, size }: { color: ColorValue; size: number }) => <SymbolView name={name} tintColor={color} size={size} />;
}

export default function CleanerLayout() {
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
  if (member.role !== "cleaner") return <Redirect href="/(tabs)" />;

  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarActiveTintColor: c.primary,
        tabBarInactiveTintColor: c.muted,
        tabBarStyle: { borderTopColor: c.line },
      }}
    >
      <Tabs.Screen name="index" options={{ title: "My jobs", tabBarIcon: tabIcon({ ios: "checklist", android: "checklist", web: "checklist" }) }} />
      <Tabs.Screen name="pay" options={{ title: "My pay", tabBarIcon: tabIcon({ ios: "banknote.fill", android: "payments", web: "payments" }) }} />
      <Tabs.Screen name="profile" options={{ title: "Profile", tabBarIcon: tabIcon({ ios: "person.crop.circle.fill", android: "account_circle", web: "account_circle" }) }} />
    </Tabs>
  );
}

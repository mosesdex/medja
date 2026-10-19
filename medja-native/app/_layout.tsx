import { Stack, router } from "expo-router";
import { Pressable, Text } from "react-native";
import { SafeAreaProvider } from "react-native-safe-area-context";
import { StatusBar } from "expo-status-bar";
import { AuthProvider } from "@/lib/auth";
import { ToastProvider } from "@/components/feedback";
import { c } from "@/lib/theme";

/** "Cancel" for forms presented as sheets. */
function CancelButton() {
  return (
    <Pressable onPress={() => router.back()} accessibilityRole="button" accessibilityLabel="Cancel" hitSlop={10}>
      <Text style={{ color: c.primary, fontSize: 17 }}>Cancel</Text>
    </Pressable>
  );
}

const sheet = { presentation: "modal" as const, headerLeft: () => <CancelButton /> };

export default function RootLayout() {
  return (
    <SafeAreaProvider>
      <AuthProvider>
        <ToastProvider>
          <StatusBar style="dark" />
          <Stack
            screenOptions={{
              // Detail screens get the platform header: system back button, swipe-back, consistent titles.
              headerShown: true,
              headerTintColor: c.primary,
              headerTitleStyle: { color: c.ink, fontWeight: "700", fontSize: 17 },
              headerStyle: { backgroundColor: c.bg },
              headerShadowVisible: false,
              headerBackTitle: "Back",
              contentStyle: { backgroundColor: c.bg },
            }}
          >
            <Stack.Screen name="index" options={{ headerShown: false }} />
            <Stack.Screen name="login" options={{ headerShown: false }} />
            <Stack.Screen name="onboarding" options={{ headerShown: false }} />
            <Stack.Screen name="(tabs)" options={{ headerShown: false, title: "Home" }} />
            <Stack.Screen name="cleaner" options={{ headerShown: false, title: "My jobs" }} />

            <Stack.Screen name="jobs/new" options={{ ...sheet, title: "New job" }} />
            <Stack.Screen name="clients/new" options={{ ...sheet, title: "New client" }} />
            <Stack.Screen name="staff/new" options={{ ...sheet, title: "Add staff" }} />
            <Stack.Screen name="invoices/new" options={{ ...sheet, title: "New invoice" }} />
            <Stack.Screen name="quotes/new" options={{ ...sheet, title: "New quote" }} />

            <Stack.Screen name="staff/index" options={{ title: "Staff" }} />
            <Stack.Screen name="clients/index" options={{ title: "Clients" }} />
            <Stack.Screen name="quotes/index" options={{ title: "Quotes" }} />
            <Stack.Screen name="receivables" options={{ title: "Receivables" }} />
            <Stack.Screen name="reports" options={{ title: "Reports" }} />
          </Stack>
        </ToastProvider>
      </AuthProvider>
    </SafeAreaProvider>
  );
}

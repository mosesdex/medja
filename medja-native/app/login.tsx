import { useEffect, useState } from "react";
import { View, Text, TextInput, Pressable, KeyboardAvoidingView, Platform, ScrollView, StyleSheet } from "react-native";
import { router } from "expo-router";
import { SafeAreaView } from "react-native-safe-area-context";
import { useAuth } from "@/lib/auth";
import { requestCode, verifyCode } from "@/lib/session";
import { c } from "@/lib/theme";
import { Button, TextField } from "@/components/ui";

const RESEND_AFTER = 30;

export default function Login() {
  const { signIn } = useAuth();
  const [email, setEmail] = useState("");
  const [code, setCode] = useState("");
  const [challenge, setChallenge] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [wait, setWait] = useState(0);

  useEffect(() => {
    if (wait <= 0) return;
    const t = setTimeout(() => setWait((w) => w - 1), 1000);
    return () => clearTimeout(t);
  }, [wait]);

  async function sendCode() {
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      setError("Enter the email you use for Medja.");
      return;
    }
    setLoading(true);
    setError(null);
    try {
      setChallenge(await requestCode(email.trim()));
      setCode("");
      setWait(RESEND_AFTER);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setLoading(false);
    }
  }

  async function verify(value = code) {
    if (!challenge || value.length !== 6) return;
    setLoading(true);
    setError(null);
    try {
      await signIn(await verifyCode(email.trim(), challenge, value));
      router.replace("/");
    } catch (e) {
      setError((e as Error).message);
      setLoading(false);
    }
  }

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: c.bg }}>
      <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === "ios" ? "padding" : undefined}>
        <ScrollView contentContainerStyle={st.wrap} keyboardShouldPersistTaps="handled">
          <View style={st.brand}>
            <View style={st.logo}><Text style={st.logoText}>M</Text></View>
            <Text style={st.brandName}>Medja</Text>
          </View>

          {!challenge ? (
            <>
              <Text style={st.title} accessibilityRole="header">Sign in</Text>
              <Text style={st.sub}>We'll email you a 6-digit code. No password needed.</Text>
              <TextField
                label="Email"
                value={email}
                onChangeText={(t) => { setEmail(t.replace(/\s/g, "")); if (error) setError(null); }}
                placeholder="you@company.com"
                autoCapitalize="none"
                autoCorrect={false}
                spellCheck={false}
                keyboardType="email-address"
                autoComplete="email"
                textContentType="emailAddress"
                returnKeyType="send"
                onSubmitEditing={sendCode}
                error={error}
              />
              <Button title="Send code" onPress={sendCode} loading={loading} disabled={!email.trim()} />
            </>
          ) : (
            <>
              <Text style={st.title} accessibilityRole="header">Check your email</Text>
              <Text style={st.sub}>
                We sent a 6-digit code to <Text style={{ fontWeight: "700", color: c.ink }}>{email}</Text>. It expires in 10 minutes.
              </Text>
              <Text style={st.label}>Code</Text>
              <TextInput
                value={code}
                onChangeText={(t) => {
                  const v = t.replace(/\D/g, "").slice(0, 6);
                  setCode(v);
                  if (error) setError(null);
                  if (v.length === 6) verify(v);
                }}
                placeholder="••••••"
                placeholderTextColor="#94A3B8"
                keyboardType="number-pad"
                textContentType="oneTimeCode"
                autoComplete="one-time-code"
                maxLength={6}
                autoFocus
                accessibilityLabel="6-digit code"
                style={[st.code, error && { borderColor: c.danger }]}
              />
              {error ? <Text style={st.error} accessibilityLiveRegion="polite">{error}</Text> : null}
              <View style={{ height: 12 }} />
              <Button title="Sign in" onPress={() => verify()} loading={loading} disabled={code.length < 6} />
              <View style={st.links}>
                <Pressable
                  onPress={sendCode}
                  disabled={wait > 0 || loading}
                  accessibilityRole="button"
                  accessibilityLabel={wait > 0 ? `Resend code in ${wait} seconds` : "Resend code"}
                  hitSlop={8}
                >
                  <Text style={[st.link, (wait > 0 || loading) && { color: c.muted }]}>
                    {wait > 0 ? `Resend code in ${wait}s` : "Resend code"}
                  </Text>
                </Pressable>
                <Pressable
                  onPress={() => { setChallenge(null); setCode(""); setError(null); }}
                  accessibilityRole="button"
                  accessibilityLabel="Use a different email"
                  hitSlop={8}
                >
                  <Text style={st.link}>Use a different email</Text>
                </Pressable>
              </View>
            </>
          )}
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const st = StyleSheet.create({
  wrap: { flexGrow: 1, justifyContent: "center", paddingHorizontal: 24, paddingVertical: 32 },
  brand: { flexDirection: "row", alignItems: "center", gap: 10, marginBottom: 32 },
  logo: { width: 44, height: 44, borderRadius: 12, backgroundColor: c.primary, alignItems: "center", justifyContent: "center" },
  logoText: { color: c.white, fontWeight: "800", fontSize: 22 },
  brandName: { fontSize: 24, fontWeight: "800", color: c.ink },
  title: { fontSize: 30, fontWeight: "800", color: c.ink, letterSpacing: -0.4 },
  sub: { fontSize: 16, color: c.muted, lineHeight: 22, marginTop: 6, marginBottom: 24 },
  label: { fontSize: 13, fontWeight: "600", color: c.ink, marginBottom: 6 },
  code: {
    minHeight: 60, borderWidth: 1, borderColor: c.line, borderRadius: 14, backgroundColor: c.white,
    fontSize: 28, fontWeight: "700", letterSpacing: 12, textAlign: "center", color: c.ink, fontVariant: ["tabular-nums"],
  },
  error: { fontSize: 14, color: c.danger, fontWeight: "600", marginTop: 8 },
  links: { flexDirection: "row", justifyContent: "space-between", marginTop: 20 },
  link: { fontSize: 15, fontWeight: "700", color: c.primary, paddingVertical: 8 },
});

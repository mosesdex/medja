import { useState } from "react";
import { View, Text, Pressable, StyleSheet } from "react-native";
import { router } from "expo-router";
import { supabase } from "@/lib/supabase";
import { useAuth } from "@/lib/auth";
import { friendly } from "@/lib/useLoad";
import { c, JOB_TYPES } from "@/lib/theme";
import { Button, Checkbox, FormSection, Screen, TextField, confirm, useToast } from "@/components/ui";

export default function Onboarding() {
  const { refreshMember, signOut } = useAuth();
  const toast = useToast();
  const [name, setName] = useState("");
  const [owner, setOwner] = useState("");
  const [city, setCity] = useState("Lagos");
  const [svc, setSvc] = useState<string[]>(JOB_TYPES.map((t) => t.value));
  const [saving, setSaving] = useState(false);
  const [errors, setErrors] = useState<{ name?: string; owner?: string; svc?: string }>({});
  const [error, setError] = useState<string | null>(null);

  function toggle(v: string, on: boolean) {
    setSvc((s) => (on ? [...s, v] : s.filter((x) => x !== v)));
  }

  async function create() {
    const e: typeof errors = {};
    if (!name.trim()) e.name = "What's your company called?";
    if (!owner.trim()) e.owner = "Enter your name so your team knows who you are.";
    if (svc.length === 0) e.svc = "Pick at least one type of cleaning.";
    setErrors(e);
    if (Object.keys(e).length) return;
    setSaving(true);
    setError(null);
    const { data: companyId, error: err } = await supabase.rpc("create_company", {
      p_name: name.trim(),
      p_city: city.trim(),
      p_service_types: svc,
      p_owner_name: owner.trim(),
    });
    if (err) {
      setError(friendly(err.message));
      setSaving(false);
      return;
    }
    if (companyId) {
      const seeded = await supabase.rpc("seed_default_templates", { p_company: companyId });
      if (seeded.error) toast("Company created. Price templates can be added later.", "error");
      else toast(`Welcome to Medja, ${owner.trim().split(" ")[0]}`);
    }
    await refreshMember();
    router.replace("/");
  }

  async function leave() {
    if (await confirm({ title: "Sign out?", message: "You can finish setting up next time you sign in.", confirmLabel: "Sign out" })) {
      await signOut();
      router.replace("/login");
    }
  }

  return (
    <Screen edges={["top", "bottom"]} footer={<Button title="Create my company" loading={saving} onPress={create} />}>
      <Text style={st.step}>Set up · 1 minute</Text>
      <Text style={st.title} accessibilityRole="header">Tell us about your company</Text>
      <Text style={st.sub}>You can change all of this later in settings.</Text>

      <FormSection title="Company">
        <TextField label="Company name" value={name} onChangeText={setName} placeholder="e.g. Sparkle Lagos Cleaning" autoCapitalize="words" error={errors.name} />
        <TextField label="City" value={city} onChangeText={setCity} placeholder="Lagos" autoCapitalize="words" />
        <TextField label="Your name" value={owner} onChangeText={setOwner} placeholder="e.g. Ada Okonkwo" autoCapitalize="words" error={errors.owner} />
      </FormSection>

      <FormSection title="What you clean">
        {JOB_TYPES.map((t) => (
          <Checkbox key={t.value} label={t.label} checked={svc.includes(t.value)} onChange={(on) => toggle(t.value, on)} />
        ))}
        {errors.svc ? <Text style={st.error}>{errors.svc}</Text> : null}
      </FormSection>

      {error ? <Text style={st.error} accessibilityLiveRegion="polite">{error}</Text> : null}

      <View style={{ alignItems: "center", marginTop: 8 }}>
        <Pressable onPress={leave} accessibilityRole="button" accessibilityLabel="Sign out" hitSlop={8}>
          <Text style={st.leave}>Not you? Sign out</Text>
        </Pressable>
      </View>
    </Screen>
  );
}

const st = StyleSheet.create({
  step: { fontSize: 13, fontWeight: "700", color: c.primary, marginTop: 12 },
  title: { fontSize: 30, fontWeight: "800", color: c.ink, letterSpacing: -0.4, marginTop: 4 },
  sub: { fontSize: 16, color: c.muted, marginTop: 6, marginBottom: 20 },
  error: { fontSize: 14, color: c.danger, fontWeight: "600", marginTop: 4, marginBottom: 8 },
  leave: { fontSize: 15, fontWeight: "600", color: c.muted, paddingVertical: 8 },
});

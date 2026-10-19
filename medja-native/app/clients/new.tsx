import { useState } from "react";
import { Text, StyleSheet } from "react-native";
import { router } from "expo-router";
import { supabase } from "@/lib/supabase";
import { useAuth } from "@/lib/auth";
import { friendly } from "@/lib/useLoad";
import { c } from "@/lib/theme";
import { Button, ChoiceChips, FormSection, Screen, TextField, useToast } from "@/components/ui";

const KINDS = [
  { value: "residential", label: "Home" },
  { value: "commercial", label: "Business" },
  { value: "developer", label: "Developer" },
] as const;
type Kind = (typeof KINDS)[number]["value"];

export default function NewClient() {
  const { member } = useAuth();
  const toast = useToast();
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [kind, setKind] = useState<Kind>("residential");
  const [siteLabel, setSiteLabel] = useState("");
  const [siteAddr, setSiteAddr] = useState("");
  const [siteAccess, setSiteAccess] = useState("");
  const [saving, setSaving] = useState(false);
  const [nameError, setNameError] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function save() {
    if (!name.trim()) { setNameError("Enter the client's name."); return; }
    setSaving(true);
    setError(null);
    try {
      const { data, error: e } = await supabase
        .from("clients")
        .insert({ company_id: member!.companyId, name: name.trim(), phone: phone.trim() || null, kind })
        .select("id").single();
      if (e || !data) throw new Error(friendly(e?.message ?? "The client wasn't saved."));
      const id = (data as { id: string }).id;
      if (siteAddr.trim() || siteLabel.trim()) {
        const site = await supabase.from("client_sites").insert({
          company_id: member!.companyId, client_id: id,
          label: siteLabel.trim() || (kind === "residential" ? "Home" : "Main site"),
          address: siteAddr.trim() || null, access_note: siteAccess.trim() || null,
        });
        if (site.error) {
          toast("Client saved, but the site didn't save", "error");
          router.replace(`/clients/${id}`);
          return;
        }
      }
      toast(`${name.trim()} added`);
      router.replace(`/clients/${id}`);
    } catch (e) {
      setError((e as Error).message);
      setSaving(false);
    }
  }

  return (
    <Screen footer={<Button title="Add client" loading={saving} onPress={save} />}>
      <FormSection title="Client">
        <TextField
          label="Name"
          value={name}
          onChangeText={(t) => { setName(t); if (nameError) setNameError(null); }}
          placeholder="e.g. Mrs. Adebayo"
          autoCapitalize="words"
          error={nameError}
          returnKeyType="next"
        />
        <TextField
          label="Phone (WhatsApp)"
          value={phone}
          onChangeText={setPhone}
          placeholder="0803 123 4567"
          keyboardType="phone-pad"
          hint="Used to send quotes, invoices and job updates on WhatsApp."
        />
        <ChoiceChips label="Type" options={[...KINDS]} value={kind} onChange={setKind} />
      </FormSection>

      <FormSection title="Site (optional)">
        <TextField label="Address" value={siteAddr} onChangeText={setSiteAddr} placeholder="12 Admiralty Way, Lekki Phase 1" autoCapitalize="words" />
        <TextField label="Site name" value={siteLabel} onChangeText={setSiteLabel} placeholder={kind === "residential" ? "Home" : "Head office"} hint="Helps when a client has more than one place." />
        <TextField label="Access notes" value={siteAccess} onChangeText={setSiteAccess} placeholder="Gate code, who to call on arrival" multiline />
      </FormSection>

      {error ? <Text style={st.error} accessibilityLiveRegion="polite">{error}</Text> : null}
    </Screen>
  );
}

const st = StyleSheet.create({
  error: { fontSize: 15, color: c.danger, fontWeight: "600", marginBottom: 12 },
});

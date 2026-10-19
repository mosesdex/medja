import { useState } from "react";
import { Text, StyleSheet } from "react-native";
import { router } from "expo-router";
import { supabase } from "@/lib/supabase";
import { useAuth } from "@/lib/auth";
import { friendly } from "@/lib/useLoad";
import { c } from "@/lib/theme";
import { toKobo } from "@/lib/money";
import { vettingProgress } from "@/features/staff/vetting";
import { Button, ChoiceChips, FormSection, Screen, TextField, useToast } from "@/components/ui";

const BASIS = [
  { value: "per_job", label: "Per job" },
  { value: "per_day", label: "Per day" },
  { value: "monthly", label: "Monthly" },
] as const;
type Basis = (typeof BASIS)[number]["value"];

export default function NewStaff() {
  const { member } = useAuth();
  const toast = useToast();
  const [f, setF] = useState({
    name: "", phone: "", role_title: "Cleaner", nin: "",
    guarantor_name: "", guarantor_phone: "", guarantor_address: "", background_check: "", pay: "",
  });
  const [basis, setBasis] = useState<Basis>("per_job");
  const [saving, setSaving] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [error, setError] = useState<string | null>(null);
  const set = (k: keyof typeof f) => (v: string) => {
    setF((s) => ({ ...s, [k]: v }));
    if (errors[k]) setErrors((e) => ({ ...e, [k]: "" }));
  };

  function validate(): boolean {
    const e: Record<string, string> = {};
    if (!f.name.trim()) e.name = "Enter their full name.";
    if (f.nin.trim() && !/^\d{11}$/.test(f.nin.trim())) e.nin = "A NIN is 11 digits.";
    if (f.pay && !Number(f.pay.replace(/[^\d.]/g, ""))) e.pay = "Enter an amount in naira.";
    setErrors(e);
    return Object.keys(e).length === 0;
  }

  async function save() {
    if (!validate()) return;
    setSaving(true);
    setError(null);
    const fields = {
      nin: f.nin.trim() || null,
      guarantor_name: f.guarantor_name.trim() || null,
      guarantor_phone: f.guarantor_phone.trim() || null,
      guarantor_address: f.guarantor_address.trim() || null,
      background_check: f.background_check.trim() || null,
    };
    const pay = f.pay.replace(/[^\d.]/g, "");
    const { data, error: e } = await supabase.from("staff_profiles").insert({
      company_id: member!.companyId, name: f.name.trim(), phone: f.phone.trim() || null,
      role_title: f.role_title.trim() || "Cleaner", ...fields,
      pay_kobo: pay ? toKobo(Number(pay)) : null, pay_basis: basis,
      vetting_status: vettingProgress(fields).complete ? "vetted" : "pending",
    }).select("id").single();
    if (e || !data) {
      setError(friendly(e?.message ?? "They weren't saved."));
      setSaving(false);
      return;
    }
    toast(`${f.name.trim()} added`);
    router.replace(`/staff/${(data as { id: string }).id}`);
  }

  return (
    <Screen footer={<Button title="Add to team" loading={saving} onPress={save} />}>
      <FormSection title="Person">
        <TextField label="Full name" value={f.name} onChangeText={set("name")} placeholder="Chidinma Okafor" autoCapitalize="words" error={errors.name} />
        <TextField label="Phone" value={f.phone} onChangeText={set("phone")} placeholder="0803 000 0000" keyboardType="phone-pad" />
        <TextField label="Role" value={f.role_title} onChangeText={set("role_title")} placeholder="Cleaner" autoCapitalize="words" />
      </FormSection>

      <FormSection title="Vetting">
        <Text style={st.help}>Fill these in now or later. A complete record marks them as vetted for clients.</Text>
        <TextField label="NIN" value={f.nin} onChangeText={set("nin")} placeholder="11-digit National ID number" keyboardType="number-pad" maxLength={11} error={errors.nin} />
        <TextField label="Guarantor's name" value={f.guarantor_name} onChangeText={set("guarantor_name")} autoCapitalize="words" />
        <TextField label="Guarantor's phone" value={f.guarantor_phone} onChangeText={set("guarantor_phone")} keyboardType="phone-pad" />
        <TextField label="Guarantor's address" value={f.guarantor_address} onChangeText={set("guarantor_address")} autoCapitalize="words" />
        <TextField label="Background check" value={f.background_check} onChangeText={set("background_check")} placeholder="e.g. Cleared Feb 2026" />
      </FormSection>

      <FormSection title="Pay">
        <ChoiceChips label="Paid" options={[...BASIS]} value={basis} onChange={setBasis} />
        <TextField label="Rate (₦)" value={f.pay} onChangeText={set("pay")} placeholder="4500" keyboardType="number-pad" error={errors.pay} />
      </FormSection>

      {error ? <Text style={st.error} accessibilityLiveRegion="polite">{error}</Text> : null}
    </Screen>
  );
}

const st = StyleSheet.create({
  help: { fontSize: 14, color: c.muted, lineHeight: 20, marginBottom: 12 },
  error: { fontSize: 15, color: c.danger, fontWeight: "600", marginBottom: 12 },
});

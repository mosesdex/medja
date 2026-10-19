import { useState } from "react";
import { View, Text, Linking, StyleSheet } from "react-native";
import { Stack, useLocalSearchParams } from "expo-router";
import * as ImagePicker from "expo-image-picker";
import { SymbolView } from "expo-symbols";
import { supabase } from "@/lib/supabase";
import { useAuth } from "@/lib/auth";
import { useLoad, must, friendly } from "@/lib/useLoad";
import { c, labelFor } from "@/lib/theme";
import { formatNaira } from "@/lib/money";
import { waLink } from "@/lib/whatsapp";
import { vettingProgress, VETTING_CHECKLIST } from "@/features/staff/vetting";
import { Avatar, Button, DataState, DetailRow, FormSection, Screen, statusColor, showError, useToast } from "@/components/ui";

type DocField = "photo_path" | "nin_doc_path" | "guarantor_id_path";

interface Staff {
  id: string; name: string; role_title: string | null; phone: string | null; vetting_status: string;
  nin: string | null; nin_doc_path: string | null; photo_path: string | null;
  guarantor_name: string | null; guarantor_phone: string | null; guarantor_address: string | null;
  guarantor_id_path: string | null; background_check: string | null; pay_kobo: number | null; pay_basis: string | null;
}

const COLS = "id, name, role_title, phone, vetting_status, nin, nin_doc_path, photo_path, guarantor_name, guarantor_phone, guarantor_address, guarantor_id_path, background_check, pay_kobo, pay_basis";

const DOCS: { field: DocField; key: string; label: string }[] = [
  { field: "photo_path", key: "photo", label: "Staff photo" },
  { field: "nin_doc_path", key: "nin", label: "NIN or ID document" },
  { field: "guarantor_id_path", key: "guarantor", label: "Guarantor's ID" },
];

export default function StaffDetail() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { member } = useAuth();
  const toast = useToast();
  const [busy, setBusy] = useState<DocField | null>(null);

  const state = useLoad(async () => {
    const s = must(await supabase.from("staff_profiles").select(COLS).eq("id", id).maybeSingle(), "this staff member") as Staff | null;
    if (!s) throw new Error("This staff member was removed or you don't have access.");
    return s;
  });

  async function upload(field: DocField, key: string, label: string) {
    setBusy(field);
    try {
      const perm = await ImagePicker.requestMediaLibraryPermissionsAsync();
      if (!perm.granted) {
        showError("Photos are off", "Allow photo access for Medja in Settings to upload documents.");
        return;
      }
      const res = await ImagePicker.launchImageLibraryAsync({ quality: 0.6 });
      if (res.canceled || !res.assets[0]) return;
      const blob = await (await fetch(res.assets[0].uri)).blob();
      const path = `${member!.companyId}/${id}/${key}-${Date.now()}.jpg`;
      const up = await supabase.storage.from("staff-docs").upload(path, blob, { contentType: "image/jpeg" });
      if (up.error) throw new Error(friendly(up.error.message));
      const row = await supabase.from("staff_profiles").update({ [field]: path }).eq("id", id);
      if (row.error) throw new Error(friendly(row.error.message));
      toast(`${label} saved`);
      await state.reload();
    } catch (e) {
      showError("Upload failed", (e as Error).message);
    } finally {
      setBusy(null);
    }
  }

  const title = state.data?.name ?? "Staff";

  if (!state.data) {
    return (
      <>
        <Stack.Screen options={{ title }} />
        <Screen><DataState state={state} rows={5}>{() => null}</DataState></Screen>
      </>
    );
  }

  const s = state.data;
  const prog = vettingProgress(s);
  const first = s.name.split(/\s+/)[0];
  const wa = s.phone ? waLink(s.phone, `Your cleaner today is ${first} from our team — vetted with ID and guarantor on record.`) : null;
  const values = s as unknown as Record<string, unknown>;

  return (
    <>
      <Stack.Screen options={{ title }} />
      <Screen
        refreshing={state.refreshing}
        onRefresh={state.refresh}
        footer={wa ? (
          <Button title="Share verified profile" variant="secondary" icon={{ ios: "checkmark.shield.fill", android: "verified_user", web: "verified_user" }} onPress={() => Linking.openURL(wa)} />
        ) : undefined}
      >
        <View style={st.hero}>
          <Avatar name={s.name} tone={s.vetting_status === "vetted" ? "primary" : "muted"} />
          <View style={{ flex: 1, minWidth: 0 }}>
            <Text style={st.name} numberOfLines={1}>{s.name}</Text>
            <Text style={st.meta} numberOfLines={1}>{s.role_title ?? "Cleaner"}{s.phone ? ` · ${s.phone}` : ""}</Text>
          </View>
        </View>

        <View style={st.progressWrap}>
          <View style={st.progressHead}>
            <Text style={[st.status, { color: statusColor(s.vetting_status) }]}>{labelFor(s.vetting_status)}</Text>
            <Text style={st.progressCount}>{prog.done} of {prog.total} checks</Text>
          </View>
          <View
            style={st.track}
            accessibilityRole="progressbar"
            accessibilityValue={{ min: 0, max: prog.total, now: prog.done }}
            accessibilityLabel="Vetting progress"
          >
            <View style={[st.fill, { width: `${(prog.done / Math.max(prog.total, 1)) * 100}%` }]} />
          </View>
        </View>

        <FormSection title="Vetting record">
          {VETTING_CHECKLIST.map((v) => {
            const on = Boolean(values[v.key]);
            return (
              <DetailRow
                key={v.key}
                label={v.label}
                value={
                  <SymbolView
                    name={on ? { ios: "checkmark.circle.fill", android: "check_circle", web: "check_circle" } : { ios: "circle", android: "radio_button_unchecked", web: "radio_button_unchecked" }}
                    tintColor={on ? c.accent : "#94A3B8"}
                    size={20}
                    accessibilityLabel={on ? "Done" : "Missing"}
                  />
                }
              />
            );
          })}
          <DetailRow
            label="Guarantor"
            last
            value={s.guarantor_name ? `${s.guarantor_name}${s.guarantor_phone ? `\n${s.guarantor_phone}` : ""}` : "Not added"}
          />
        </FormSection>

        <FormSection title="Documents">
          <Text style={st.help}>Stored privately. Only your company can see them.</Text>
          {DOCS.map((d, i) => {
            const onFile = Boolean(values[d.field]);
            return (
              <View key={d.field} style={[st.doc, i > 0 && st.docRule]}>
                <SymbolView
                  name={onFile ? { ios: "doc.fill", android: "description", web: "description" } : { ios: "doc", android: "note_add", web: "note_add" }}
                  tintColor={onFile ? c.accent : c.muted}
                  size={20}
                />
                <View style={{ flex: 1 }}>
                  <Text style={st.docLabel}>{d.label}</Text>
                  <Text style={[st.docState, { color: onFile ? c.accent : c.muted }]}>{onFile ? "On file" : "Not uploaded"}</Text>
                </View>
                <View style={{ width: 120 }}>
                  <Button
                    title={onFile ? "Replace" : "Upload"}
                    variant={onFile ? "outline" : "secondary"}
                    loading={busy === d.field}
                    disabled={!!busy}
                    onPress={() => upload(d.field, d.key, d.label)}
                  />
                </View>
              </View>
            );
          })}
        </FormSection>

        <FormSection title="Pay">
          <DetailRow
            label="Rate"
            last
            value={s.pay_kobo ? `${formatNaira(s.pay_kobo)} ${labelFor(String(s.pay_basis ?? "")).toLowerCase()}` : "Not set"}
          />
        </FormSection>
      </Screen>
    </>
  );
}

const st = StyleSheet.create({
  hero: { flexDirection: "row", alignItems: "center", gap: 12, marginBottom: 16 },
  name: { fontSize: 24, fontWeight: "800", color: c.ink },
  meta: { fontSize: 14, color: c.muted, marginTop: 2 },
  progressWrap: { marginBottom: 20 },
  progressHead: { flexDirection: "row", justifyContent: "space-between", alignItems: "baseline", marginBottom: 8 },
  status: { fontSize: 15, fontWeight: "800" },
  progressCount: { fontSize: 13, fontWeight: "600", color: c.muted },
  track: { height: 8, borderRadius: 4, backgroundColor: c.mutedBg, overflow: "hidden" },
  fill: { height: 8, borderRadius: 4, backgroundColor: c.accent },
  help: { fontSize: 14, color: c.muted, marginBottom: 4 },
  doc: { flexDirection: "row", alignItems: "center", gap: 12, paddingVertical: 12 },
  docRule: { borderTopWidth: 1, borderTopColor: c.line },
  docLabel: { fontSize: 15, fontWeight: "700", color: c.ink },
  docState: { fontSize: 13, fontWeight: "600", marginTop: 2 },
});

import { useEffect, useState } from "react";
import { View, Text, Platform, Pressable, StyleSheet } from "react-native";
import DateTimePicker, { DateTimePickerAndroid } from "@react-native-community/datetimepicker";
import { router, useLocalSearchParams } from "expo-router";
import { supabase } from "@/lib/supabase";
import { useAuth } from "@/lib/auth";
import { useLoad, must, friendly } from "@/lib/useLoad";
import { c, JOB_TYPES } from "@/lib/theme";
import { toKobo } from "@/lib/money";
import { DEFAULT_CHECKLISTS } from "@/features/jobs/checklists";
import { Button, ChoiceChips, DataState, EmptyState, FormSection, Screen, SearchSelect, TextField, useToast } from "@/components/ui";

interface Client { id: string; name: string; client_sites: { id: string; label: string }[] }
type JobType = (typeof JOB_TYPES)[number]["value"];

/** Next whole hour, so the default isn't "right now, 15:54". */
function nextHour(): Date {
  const d = new Date();
  d.setHours(d.getHours() + 1, 0, 0, 0);
  return d;
}

export default function NewJob() {
  const { member } = useAuth();
  const toast = useToast();
  const params = useLocalSearchParams<{ client?: string }>();
  const [clientId, setClientId] = useState<string | null>(params.client ?? null);
  const [siteId, setSiteId] = useState<string | null>(null);
  const [type, setType] = useState<JobType>("residential");
  const [when, setWhen] = useState(nextHour);
  const [naira, setNaira] = useState("");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const state = useLoad(async () =>
    (must(await supabase.from("clients").select("id, name, client_sites(id, label)").order("name"), "clients") ?? []) as unknown as Client[],
  );

  const clients = state.data ?? [];
  const sites = clients.find((x) => x.id === clientId)?.client_sites ?? [];

  // A client with one site: pick it for them.
  useEffect(() => {
    setSiteId(sites.length === 1 ? sites[0].id : null);
  }, [clientId, sites.length]); // eslint-disable-line react-hooks/exhaustive-deps

  const value = naira.replace(/[^\d.]/g, "");
  const valueError = naira && !Number(value) ? "Enter an amount in naira, e.g. 55000" : null;

  async function save() {
    if (!clientId) { setError("Pick who the job is for."); return; }
    if (valueError) return;
    setSaving(true);
    setError(null);
    try {
      const { data: job, error: e } = await supabase.from("jobs").insert({
        company_id: member!.companyId, client_id: clientId, site_id: siteId,
        type, scheduled_at: when.toISOString(), value_kobo: value ? toKobo(Number(value)) : null,
      }).select("id").single();
      if (e || !job) throw new Error(friendly(e?.message ?? "The job wasn't saved."));
      const jobId = (job as { id: string }).id;
      const items = (DEFAULT_CHECKLISTS[type] ?? []).map((label, i) => ({
        company_id: member!.companyId, job_id: jobId, label, position: i,
      }));
      if (items.length) await supabase.from("job_checklist_items").insert(items);
      toast("Job booked");
      router.replace(`/jobs/${jobId}`);
    } catch (e) {
      setError((e as Error).message);
      setSaving(false);
    }
  }

  if (state.data && clients.length === 0) {
    return (
      <Screen>
        <EmptyState
          icon={{ ios: "person.crop.circle.badge.plus", android: "person_add", web: "person_add" }}
          title="Add a client first"
          text="Jobs are booked for a client. Add one, then come back to book."
          action={{ label: "Add a client", onPress: () => router.replace("/clients/new") }}
        />
      </Screen>
    );
  }

  return (
    <Screen footer={<Button title="Book job" loading={saving} disabled={!state.data} onPress={save} />}>
      <DataState state={state} rows={4}>
        {() => (
          <>
            <FormSection title="Who and where">
              <SearchSelect
                label="Client"
                items={clients.map((x) => ({ id: x.id, label: x.name, detail: x.client_sites.map((s) => s.label).join(", ") || undefined }))}
                value={clientId}
                onChange={setClientId}
                emptyText="No clients yet."
                placeholder="Search clients"
              />
              {sites.length > 1 ? (
                <ChoiceChips label="Site" options={sites.map((s) => ({ value: s.id, label: s.label }))} value={siteId} onChange={setSiteId} />
              ) : sites.length === 1 ? (
                <Text style={st.note}>Site: {sites[0].label}</Text>
              ) : clientId ? (
                <Text style={st.note}>This client has no saved site. You can add the address on the client's page.</Text>
              ) : null}
            </FormSection>

            <FormSection title="What and when">
              <ChoiceChips label="Type of clean" options={[...JOB_TYPES]} value={type} onChange={setType} />
              <DateTimeField value={when} onChange={setWhen} />
              <TextField
                label="Price (₦)"
                value={naira}
                onChangeText={setNaira}
                placeholder="e.g. 55000"
                keyboardType="number-pad"
                hint="Optional. Leave empty to price it later."
                error={valueError}
              />
            </FormSection>

            {error ? <Text style={st.error} accessibilityLiveRegion="polite">{error}</Text> : null}
          </>
        )}
      </DataState>
    </Screen>
  );
}

/**
 * Date and time. iOS: compact native pickers. Android: tap to open the
 * system date dialog, then the time dialog.
 */
function DateTimeField({ value, onChange }: { value: Date; onChange: (d: Date) => void }) {
  const label = value.toLocaleString("en-NG", { weekday: "short", day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" });

  if (Platform.OS === "ios") {
    return (
      <View style={st.field}>
        <Text style={st.label}>Date and time</Text>
        <View style={st.iosRow}>
          <DateTimePicker value={value} mode="date" display="compact" onChange={(_e, d) => d && onChange(d)} accentColor={c.primary} />
          <DateTimePicker value={value} mode="time" display="compact" minuteInterval={15} onChange={(_e, d) => d && onChange(d)} accentColor={c.primary} />
        </View>
      </View>
    );
  }

  function openAndroid() {
    DateTimePickerAndroid.open({
      value,
      mode: "date",
      onChange: (e, d) => {
        if (e.type !== "set" || !d) return;
        DateTimePickerAndroid.open({
          value: d,
          mode: "time",
          is24Hour: true,
          onChange: (e2, t) => { if (e2.type === "set" && t) onChange(t); },
        });
      },
    });
  }

  return (
    <View style={st.field}>
      <Text style={st.label}>Date and time</Text>
      <Pressable onPress={openAndroid} accessibilityRole="button" accessibilityLabel={`Date and time, ${label}. Change`} style={st.androidBtn}>
        <Text style={st.androidText}>{label}</Text>
        <Text style={st.change}>Change</Text>
      </Pressable>
    </View>
  );
}

const st = StyleSheet.create({
  note: { fontSize: 14, color: c.muted, marginTop: -4, marginBottom: 4 },
  error: { fontSize: 15, color: c.danger, fontWeight: "600", marginBottom: 12 },
  field: { marginBottom: 16 },
  label: { fontSize: 13, fontWeight: "600", color: c.ink, marginBottom: 6 },
  iosRow: { flexDirection: "row", gap: 8, alignItems: "center", marginLeft: -10 },
  androidBtn: {
    minHeight: 48, borderWidth: 1, borderColor: c.line, borderRadius: 12, paddingHorizontal: 14,
    flexDirection: "row", alignItems: "center", justifyContent: "space-between", backgroundColor: c.white,
  },
  androidText: { fontSize: 16, color: c.ink },
  change: { fontSize: 15, fontWeight: "700", color: c.primary },
});

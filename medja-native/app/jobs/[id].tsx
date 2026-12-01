import { useState } from "react";
import { View, Text, Linking, StyleSheet } from "react-native";
import { Stack, useLocalSearchParams, router } from "expo-router";
import * as Location from "expo-location";
import * as ImagePicker from "expo-image-picker";
import { supabase } from "@/lib/supabase";
import { useAuth } from "@/lib/auth";
import { useLoad, must, friendly } from "@/lib/useLoad";
import { c, labelFor } from "@/lib/theme";
import { formatNaira } from "@/lib/money";
import { waLink } from "@/lib/whatsapp";
import {
  Button, Checkbox, DataState, DetailRow, FormSection, Screen, statusColor,
  confirm, showError, useToast,
} from "@/components/ui";

interface Job {
  id: string; type: string; status: string; scheduled_at: string; value_kobo: number | null; notes: string | null;
  clients: { name: string; phone: string | null } | null;
  client_sites: { label: string; address: string | null; access_note: string | null } | null;
}
interface Item { id: string; label: string; done: boolean }

const FINISHED = ["done", "invoiced", "paid"];

/** Best-effort GPS fix for check-in / check-out; never blocks the action. */
async function currentFix(): Promise<{ lat: number | null; lng: number | null; located: boolean }> {
  try {
    const { status } = await Location.requestForegroundPermissionsAsync();
    if (status !== "granted") return { lat: null, lng: null, located: false };
    const pos = await Location.getCurrentPositionAsync({});
    return { lat: pos.coords.latitude, lng: pos.coords.longitude, located: true };
  } catch {
    return { lat: null, lng: null, located: false };
  }
}

export default function JobDetail() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { member, session, loading: authLoading } = useAuth();
  const toast = useToast();
  const isCleaner = member?.role === "cleaner";
  const [busy, setBusy] = useState<null | "checkin" | "complete" | "before" | "after">(null);
  const [items, setItems] = useState<Item[] | null>(null);

  const state = useLoad(async () => {
    const [j, it, me] = await Promise.all([
      // Cleaners can't read the jobs table (or prices); my_jobs is their own jobs.
      isCleaner
        ? supabase
            .from("my_jobs")
            .select("id, type, status, scheduled_at, notes, clients(name, phone), client_sites(label, address, access_note)")
            .eq("id", id).maybeSingle()
        : supabase
            .from("jobs")
            .select("id, type, status, scheduled_at, value_kobo, notes, clients(name, phone), client_sites(label, address, access_note)")
            .eq("id", id).maybeSingle(),
      supabase.from("job_checklist_items").select("id, label, done").eq("job_id", id).order("position"),
      session
        ? supabase.from("staff_profiles").select("id").eq("user_id", session.user.id).maybeSingle()
        : Promise.resolve({ data: null, error: null }),
    ]);
    const job = must(j, "this job") as unknown as Job | null;
    if (!job) throw new Error("This job was deleted or you don't have access to it.");
    setItems((must(it, "the checklist") as Item[]) ?? []);
    return { job, staffId: (me.data as { id: string } | null)?.id ?? null };
  }, !authLoading); // the query depends on the role, so wait until it's known (cold deep link)

  // Cleaners can't write the jobs table; their RPC only moves status forward.
  function setStatus(status: "in_progress" | "done") {
    return isCleaner
      ? supabase.rpc("cleaner_set_job_status", { p_job: id, p_status: status })
      : supabase.from("jobs").update({ status }).eq("id", id);
  }

  async function logEvent(type: "check_in" | "check_out", staffId: string | null) {
    const fix = await currentFix();
    const { error } = await supabase.from("job_events").insert({
      company_id: member!.companyId, job_id: id, staff_id: staffId, type, ...fix,
    });
    if (error) throw new Error(friendly(error.message));
    return fix.located;
  }

  async function checkIn(staffId: string | null) {
    setBusy("checkin");
    try {
      const located = await logEvent("check_in", staffId);
      const { error } = await setStatus("in_progress");
      if (error) throw new Error(friendly(error.message));
      toast(located ? "Checked in at site" : "Checked in (location was off)");
      await state.reload();
    } catch (e) {
      showError("Couldn't check in", (e as Error).message);
    } finally {
      setBusy(null);
    }
  }

  async function complete(job: Job, staffId: string | null) {
    const left = (items ?? []).filter((i) => !i.done).length;
    const ok = await confirm({
      title: "Complete this job?",
      message: left > 0
        ? `${left} checklist item${left === 1 ? " is" : "s are"} still open. The client can then be invoiced.`
        : "The client can then be invoiced.",
      confirmLabel: "Complete job",
    });
    if (!ok) return;
    setBusy("complete");
    try {
      // Records when the team left, so attendance shows hours worked.
      if (job.status === "in_progress") await logEvent("check_out", staffId);
      const { error } = await setStatus("done");
      if (error) throw new Error(friendly(error.message));
      toast("Job completed");
      await state.reload();
    } catch (e) {
      showError("Couldn't complete the job", (e as Error).message);
    } finally {
      setBusy(null);
    }
  }

  async function addPhoto(kind: "before" | "after") {
    setBusy(kind);
    try {
      const perm = await ImagePicker.requestCameraPermissionsAsync();
      if (!perm.granted) {
        showError("Camera is off", "Allow camera access for Medja in Settings to add job photos.");
        return;
      }
      const res = await ImagePicker.launchCameraAsync({ quality: 0.5, allowsEditing: false });
      if (res.canceled || !res.assets[0]) return;
      const blob = await (await fetch(res.assets[0].uri)).blob();
      const path = `${member!.companyId}/${id}/${kind}-${Date.now()}.jpg`;
      const up = await supabase.storage.from("job-photos").upload(path, blob, { contentType: "image/jpeg" });
      if (up.error) throw new Error(friendly(up.error.message));
      const row = await supabase.from("job_photos").insert({ company_id: member!.companyId, job_id: id, kind, path });
      if (row.error) throw new Error(friendly(row.error.message));
      toast(kind === "before" ? "Before photo saved" : "After photo saved");
    } catch (e) {
      showError("Photo didn't upload", (e as Error).message);
    } finally {
      setBusy(null);
    }
  }

  async function toggle(itemId: string, done: boolean) {
    setItems((s) => (s ?? []).map((i) => (i.id === itemId ? { ...i, done } : i)));
    const { error } = await supabase.from("job_checklist_items").update({ done }).eq("id", itemId);
    if (error) {
      setItems((s) => (s ?? []).map((i) => (i.id === itemId ? { ...i, done: !done } : i)));
      showError("Couldn't update the checklist", friendly(error.message));
    }
  }

  const title = state.data?.job.clients?.name ?? "Job";

  if (!state.data) {
    return (
      <>
        <Stack.Screen options={{ title }} />
        <Screen>
          <DataState state={state} rows={5}>{() => null}</DataState>
        </Screen>
      </>
    );
  }

  const { job, staffId } = state.data;
  const client = job.clients;
  const site = job.client_sites;
  const when = new Date(job.scheduled_at).toLocaleString("en-NG", { weekday: "short", day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" });
  const wa = client?.phone ? waLink(client.phone, `Hello ${client.name}, update on your cleaning job scheduled ${when}.`) : null;
  const list = items ?? [];
  const doneCount = list.filter((i) => i.done).length;
  const finished = FINISHED.includes(job.status);

  const primary = job.status === "booked" || job.status === "en_route"
    ? <Button title="Check in at site" icon={{ ios: "location.fill", android: "location_on", web: "location_on" }} loading={busy === "checkin"} disabled={!!busy} onPress={() => checkIn(staffId)} />
    : !finished
      ? <Button title="Complete job" icon={{ ios: "checkmark.circle.fill", android: "check_circle", web: "check_circle" }} loading={busy === "complete"} disabled={!!busy} onPress={() => complete(job, staffId)} />
      : !isCleaner && job.status === "done"
        ? <Button title="Create invoice" icon={{ ios: "doc.text.fill", android: "receipt_long", web: "receipt_long" }} onPress={() => router.push(`/invoices/new?job=${id}`)} />
        : null;

  return (
    <>
      <Stack.Screen options={{ title }} />
      <Screen refreshing={state.refreshing} onRefresh={state.refresh} footer={primary}>
        <View style={st.hero}>
          <View style={[st.dot, { backgroundColor: statusColor(job.status) }]} />
          <Text style={[st.status, { color: statusColor(job.status) }]}>{labelFor(job.status)}</Text>
          <Text style={st.heroMeta}>· {labelFor(job.type)}</Text>
        </View>
        <Text style={st.when}>{when}</Text>

        <FormSection>
          {site ? (
            <DetailRow
              label={site.label}
              value={site.address ? (
                <Text
                  style={st.link}
                  accessibilityRole="link"
                  accessibilityHint="Opens the address in Maps"
                  onPress={() => Linking.openURL(`https://maps.google.com/?q=${encodeURIComponent(site.address!)}`)}
                >
                  {site.address}
                </Text>
              ) : "No address saved"}
            />
          ) : null}
          {site?.access_note ? <DetailRow label="Access" value={site.access_note} /> : null}
          {job.notes ? <DetailRow label="Notes" value={job.notes} /> : null}
          {!isCleaner ? <DetailRow label="Value" value={formatNaira(job.value_kobo ?? 0)} /> : null}
          <DetailRow label="Client phone" value={client?.phone ?? "Not saved"} last />
        </FormSection>

        {list.length > 0 ? (
          <FormSection title={`Checklist · ${doneCount} of ${list.length} done`}>
            {list.map((i) => (
              <Checkbox key={i.id} label={i.label} checked={i.done} strike onChange={(v) => toggle(i.id, v)} />
            ))}
          </FormSection>
        ) : null}

        <FormSection title="Photos">
          <Text style={st.help}>Before and after photos protect you if a client disputes the work.</Text>
          <View style={{ flexDirection: "row", gap: 8, marginTop: 12 }}>
            <View style={{ flex: 1 }}>
              <Button title="Before" variant="secondary" icon={{ ios: "camera.fill", android: "photo_camera", web: "photo_camera" }} loading={busy === "before"} disabled={!!busy} onPress={() => addPhoto("before")} />
            </View>
            <View style={{ flex: 1 }}>
              <Button title="After" variant="secondary" icon={{ ios: "camera.fill", android: "photo_camera", web: "photo_camera" }} loading={busy === "after"} disabled={!!busy} onPress={() => addPhoto("after")} />
            </View>
          </View>
        </FormSection>

        {wa ? (
          <Button title="Message client on WhatsApp" variant="outline" icon={{ ios: "message.fill", android: "chat", web: "chat" }} onPress={() => Linking.openURL(wa)} />
        ) : null}
      </Screen>
    </>
  );
}

const st = StyleSheet.create({
  hero: { flexDirection: "row", alignItems: "center", gap: 6 },
  dot: { width: 10, height: 10, borderRadius: 5, marginRight: 2 },
  status: { fontSize: 15, fontWeight: "800" },
  heroMeta: { fontSize: 15, fontWeight: "600", color: c.muted },
  when: { fontSize: 26, fontWeight: "800", color: c.ink, letterSpacing: -0.3, marginTop: 4, marginBottom: 16 },
  link: { fontSize: 15, fontWeight: "600", color: c.primary, textAlign: "right" },
  help: { fontSize: 14, color: c.muted, lineHeight: 20 },
});

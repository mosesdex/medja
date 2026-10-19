import { useState } from "react";
import { Text, StyleSheet } from "react-native";
import { router } from "expo-router";
import { supabase } from "@/lib/supabase";
import { useAuth } from "@/lib/auth";
import { useLoad, must, friendly } from "@/lib/useLoad";
import { c } from "@/lib/theme";
import { LineItemsEditor, TotalsBox, cleanLines, type DraftLine } from "@/components/LineItems";
import { Button, DataState, EmptyState, FormSection, Screen, SearchSelect, useToast } from "@/components/ui";

interface Client { id: string; name: string; phone: string | null }
interface Tpl { id: string; label: string; floor_kobo: number }

export default function NewQuote() {
  const { member } = useAuth();
  const toast = useToast();
  const [clientId, setClientId] = useState<string | null>(null);
  const [lines, setLines] = useState<DraftLine[]>([{ label: "", amount: "" }]);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const state = useLoad(async () => {
    const [cl, tp] = await Promise.all([
      supabase.from("clients").select("id, name, phone").order("name"),
      supabase.from("quote_templates").select("id, label, floor_kobo").order("position"),
    ]);
    return {
      clients: (must(cl, "clients") ?? []) as Client[],
      templates: (must(tp, "price templates") ?? []) as Tpl[],
    };
  });

  const clean = cleanLines(lines);
  const total = clean.reduce((s, l) => s + l.amount_kobo, 0);

  async function save() {
    if (!clientId) { setError("Pick who the quote is for."); return; }
    if (!clean.length) { setError("Add at least one line with a description and an amount."); return; }
    setSaving(true);
    setError(null);
    try {
      const { data: q, error: e } = await supabase.from("quotes").insert({
        company_id: member!.companyId, client_id: clientId, total_kobo: total, status: "draft",
      }).select("id").single();
      if (e || !q) throw new Error(friendly(e?.message ?? "The quote wasn't saved."));
      const qid = (q as { id: string }).id;
      const ln = await supabase.from("quote_lines").insert(
        clean.map((l) => ({ company_id: member!.companyId, quote_id: qid, label: l.label, amount_kobo: l.amount_kobo })),
      );
      if (ln.error) throw new Error(`The quote was created but its lines didn't save. ${friendly(ln.error.message)}`);
      toast("Quote saved");
      router.replace(`/quotes/${qid}`);
    } catch (err) {
      setError((err as Error).message);
      setSaving(false);
    }
  }

  if (state.data && state.data.clients.length === 0) {
    return (
      <Screen>
        <EmptyState
          icon={{ ios: "person.crop.circle.badge.plus", android: "person_add", web: "person_add" }}
          title="Add a client first"
          text="Quotes are prepared for a client. Add one, then come back."
          action={{ label: "Add a client", onPress: () => router.replace("/clients/new") }}
        />
      </Screen>
    );
  }

  return (
    <Screen
      footer={
        <>
          <TotalsBox rows={[{ label: "Quote total", value: total, strong: true }]} />
          <Button title="Save quote" loading={saving} disabled={!state.data} onPress={save} />
        </>
      }
    >
      <DataState state={state} rows={3}>
        {({ clients, templates }) => (
          <>
            <FormSection title="For">
              <SearchSelect
                label="Client"
                items={clients.map((x) => ({ id: x.id, label: x.name, detail: x.phone ?? undefined }))}
                value={clientId}
                onChange={setClientId}
                emptyText="No clients yet."
                placeholder="Search clients"
              />
            </FormSection>

            <FormSection title="Lines">
              <LineItemsEditor lines={lines} onChange={setLines} templates={templates} />
            </FormSection>

            {error ? <Text style={st.error} accessibilityLiveRegion="polite">{error}</Text> : null}
          </>
        )}
      </DataState>
    </Screen>
  );
}

const st = StyleSheet.create({
  error: { fontSize: 15, color: c.danger, fontWeight: "600", marginBottom: 12 },
});

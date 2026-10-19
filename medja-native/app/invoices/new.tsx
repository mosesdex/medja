import { useEffect, useState } from "react";
import { Text, StyleSheet } from "react-native";
import { useLocalSearchParams, router } from "expo-router";
import { supabase } from "@/lib/supabase";
import { useAuth } from "@/lib/auth";
import { useLoad, must, friendly } from "@/lib/useLoad";
import { c, labelFor } from "@/lib/theme";
import { toKobo, applyVat } from "@/lib/money";
import { computeInvoice } from "@/features/invoices/calc";
import { LineItemsEditor, TotalsBox, cleanLines, type DraftLine } from "@/components/LineItems";
import { Button, Checkbox, DataState, EmptyState, FormSection, Screen, SearchSelect, TextField, useToast } from "@/components/ui";

interface Client { id: string; name: string; phone: string | null }

export default function NewInvoice() {
  const { member } = useAuth();
  const toast = useToast();
  const { job } = useLocalSearchParams<{ job?: string }>();
  const [clientId, setClientId] = useState<string | null>(null);
  const [lines, setLines] = useState<DraftLine[]>([{ label: "", amount: "" }]);
  const [vat, setVat] = useState(false);
  const [deposit, setDeposit] = useState("");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const state = useLoad(async () => {
    const [cl, jb] = await Promise.all([
      supabase.from("clients").select("id, name, phone").order("name"),
      job ? supabase.from("jobs").select("client_id, type, value_kobo").eq("id", job).maybeSingle() : Promise.resolve({ data: null, error: null }),
    ]);
    return {
      clients: (must(cl, "clients") ?? []) as Client[],
      job: jb.data as { client_id: string; type: string; value_kobo: number | null } | null,
    };
  });

  // Coming from a finished job: pre-fill the client and a line for it.
  useEffect(() => {
    const j = state.data?.job;
    if (!j) return;
    setClientId(j.client_id);
    if (j.value_kobo) setLines([{ label: `${labelFor(j.type)} clean`, amount: String(j.value_kobo / 100) }]);
  }, [state.data?.job]);

  const clean = cleanLines(lines);
  const subtotal = clean.reduce((s, l) => s + l.amount_kobo, 0);
  const vatKobo = vat ? applyVat(subtotal).vat : 0;
  const total = subtotal + vatKobo;
  const depositKobo = toKobo(Number(deposit.replace(/[^\d.]/g, "")) || 0);
  const depositError = depositKobo > total && total > 0 ? "The deposit is more than the invoice total." : null;

  async function save() {
    if (!clientId) { setError("Pick who to invoice."); return; }
    if (!clean.length) { setError("Add at least one line with a description and an amount."); return; }
    if (depositError) return;
    setSaving(true);
    setError(null);
    try {
      const t = computeInvoice(clean, { vat, deposit_kobo: depositKobo });
      const num = await supabase.rpc("next_invoice_number", { p_company: member!.companyId });
      if (num.error || !num.data) throw new Error(friendly(num.error?.message ?? "Couldn't number the invoice."));
      const { data: inv, error: e } = await supabase.from("invoices").insert({
        company_id: member!.companyId, client_id: clientId, job_id: job || null,
        number: num.data, subtotal_kobo: t.subtotal_kobo, vat_kobo: t.vat_kobo,
        deposit_kobo: depositKobo, total_kobo: t.total_kobo,
        status: t.balance_kobo <= 0 ? "paid" : "balance_due",
      }).select("id").single();
      if (e || !inv) throw new Error(friendly(e?.message ?? "The invoice wasn't saved."));
      const iid = (inv as { id: string }).id;
      const ln = await supabase.from("invoice_lines").insert(
        clean.map((l) => ({ company_id: member!.companyId, invoice_id: iid, label: l.label, amount_kobo: l.amount_kobo })),
      );
      if (ln.error) throw new Error(`Invoice ${num.data} was created but its lines didn't save. Open it and check. ${friendly(ln.error.message)}`);
      toast(`Invoice ${num.data} created`);
      router.replace(`/invoices/${iid}`);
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
          text="Invoices are sent to a client. Add one, then come back."
          action={{ label: "Add a client", onPress: () => router.replace("/clients/new") }}
        />
      </Screen>
    );
  }

  return (
    <Screen
      footer={
        <>
          <TotalsBox
            rows={[
              ...(vat ? [{ label: "Subtotal", value: subtotal }, { label: "VAT (7.5%)", value: vatKobo }] : []),
              ...(depositKobo > 0 ? [{ label: "Deposit received", value: depositKobo, negative: true }] : []),
              { label: depositKobo > 0 ? "Balance due" : "Total", value: Math.max(0, total - depositKobo), strong: true },
            ]}
          />
          <Button title="Create invoice" loading={saving} disabled={!state.data} onPress={save} />
        </>
      }
    >
      <DataState state={state} rows={3}>
        {({ clients }) => (
          <>
            <FormSection title="Bill to">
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
              <LineItemsEditor lines={lines} onChange={setLines} />
            </FormSection>

            <FormSection title="Extras">
              <Checkbox label="Add VAT (7.5%)" checked={vat} onChange={setVat} />
              <TextField
                label="Deposit already received (₦)"
                value={deposit}
                onChangeText={setDeposit}
                placeholder="0"
                keyboardType="number-pad"
                error={depositError}
                hint="Leave empty if nothing has been paid yet."
              />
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

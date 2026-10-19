import { useState } from "react";
import { Text, Linking, StyleSheet } from "react-native";
import { Stack, useLocalSearchParams, router } from "expo-router";
import { supabase } from "@/lib/supabase";
import { useAuth } from "@/lib/auth";
import { useLoad, must, friendly } from "@/lib/useLoad";
import { c, labelFor } from "@/lib/theme";
import { formatNaira } from "@/lib/money";
import { waLink } from "@/lib/whatsapp";
import { Button, DataState, DetailRow, FormSection, Screen, statusColor, confirm, showError, useToast } from "@/components/ui";

interface Quote { id: string; total_kobo: number; status: string; client_id: string; created_at: string; clients: { name: string; phone: string | null } | null }
interface Line { label: string; amount_kobo: number }

export default function QuoteDetail() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { member } = useAuth();
  const toast = useToast();
  const [busy, setBusy] = useState(false);

  const state = useLoad(async () => {
    const [q, l] = await Promise.all([
      supabase.from("quotes").select("id, total_kobo, status, client_id, created_at, clients(name, phone)").eq("id", id).maybeSingle(),
      supabase.from("quote_lines").select("label, amount_kobo").eq("quote_id", id),
    ]);
    const quote = must(q, "this quote") as unknown as Quote | null;
    if (!quote) throw new Error("This quote was deleted or you don't have access to it.");
    return { quote, lines: (must(l, "quote lines") ?? []) as Line[] };
  });

  if (!state.data) {
    return (
      <>
        <Stack.Screen options={{ title: "Quote" }} />
        <Screen><DataState state={state} rows={4}>{() => null}</DataState></Screen>
      </>
    );
  }

  const { quote: q, lines } = state.data;
  const client = q.clients;
  const invoiced = q.status === "invoiced";
  const wa = client?.phone
    ? waLink(client.phone, `Hello ${client.name}, here is your cleaning quote:\n${lines.map((l) => `• ${l.label}: ${formatNaira(l.amount_kobo)}`).join("\n")}\n\nTotal: ${formatNaira(q.total_kobo)}. Reply to book.`)
    : null;

  async function convert() {
    const ok = await confirm({
      title: "Turn this quote into an invoice?",
      message: `${client?.name ?? "The client"} will owe ${formatNaira(q.total_kobo)}. You can send it from the invoice.`,
      confirmLabel: "Create invoice",
    });
    if (!ok) return;
    setBusy(true);
    try {
      const num = await supabase.rpc("next_invoice_number", { p_company: member!.companyId });
      if (num.error || !num.data) throw new Error(friendly(num.error?.message ?? "Couldn't number the invoice."));
      const inv = await supabase.from("invoices").insert({
        company_id: member!.companyId, client_id: q.client_id, number: num.data,
        subtotal_kobo: q.total_kobo, vat_kobo: 0, deposit_kobo: 0, total_kobo: q.total_kobo, status: "balance_due",
      }).select("id").single();
      if (inv.error || !inv.data) throw new Error(friendly(inv.error?.message ?? "The invoice wasn't created."));
      const iid = (inv.data as { id: string }).id;
      const ln = await supabase.from("invoice_lines").insert(
        lines.map((l) => ({ company_id: member!.companyId, invoice_id: iid, label: l.label, amount_kobo: l.amount_kobo })),
      );
      if (ln.error) throw new Error(`Invoice created but its lines didn't save: ${friendly(ln.error.message)}`);
      await supabase.from("quotes").update({ status: "invoiced" }).eq("id", id);
      toast(`Invoice ${num.data} created`);
      router.replace(`/invoices/${iid}`);
    } catch (e) {
      showError("Couldn't create the invoice", (e as Error).message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <>
      <Stack.Screen options={{ title: `Quote for ${client?.name ?? "client"}` }} />
      <Screen
        refreshing={state.refreshing}
        onRefresh={state.refresh}
        footer={
          <>
            {wa ? <Button title="Send quote on WhatsApp" variant="secondary" icon={{ ios: "message.fill", android: "chat", web: "chat" }} onPress={() => Linking.openURL(wa)} /> : null}
            {!invoiced ? <Button title="Turn into invoice" icon={{ ios: "doc.text.fill", android: "receipt_long", web: "receipt_long" }} loading={busy} onPress={convert} /> : null}
          </>
        }
      >
        <Text style={st.client}>{client?.name ?? "Client"}</Text>
        <Text style={[st.status, { color: statusColor(q.status) }]}>
          {labelFor(q.status)} · {new Date(q.created_at).toLocaleDateString("en-NG", { day: "numeric", month: "short", year: "numeric" })}
        </Text>
        <Text style={st.total} numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.6}>{formatNaira(q.total_kobo)}</Text>

        <FormSection title="Breakdown">
          {lines.map((l, i) => <DetailRow key={i} label={l.label} value={formatNaira(l.amount_kobo)} />)}
          <DetailRow label="Total" value={formatNaira(q.total_kobo)} bold last />
        </FormSection>
      </Screen>
    </>
  );
}

const st = StyleSheet.create({
  client: { fontSize: 17, fontWeight: "700", color: c.ink },
  status: { fontSize: 15, fontWeight: "800", marginTop: 12 },
  total: { fontSize: 40, fontWeight: "800", color: c.ink, letterSpacing: -0.8, fontVariant: ["tabular-nums"], marginTop: 2, marginBottom: 20 },
});

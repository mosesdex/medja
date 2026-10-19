import { useState } from "react";
import { Text, Linking, StyleSheet } from "react-native";
import { Stack, useLocalSearchParams } from "expo-router";
import { supabase } from "@/lib/supabase";
import { useLoad, must, friendly } from "@/lib/useLoad";
import { c, labelFor } from "@/lib/theme";
import { formatNaira } from "@/lib/money";
import { waLink } from "@/lib/whatsapp";
import { balanceKobo, paidKobo } from "@/features/invoices/balance";
import {
  Button, DataState, DetailRow, FormSection, Screen, statusColor, confirm, showError, useToast,
} from "@/components/ui";

interface Inv {
  id: string; number: string; subtotal_kobo: number; vat_kobo: number; deposit_kobo: number; total_kobo: number;
  status: string; created_at: string; due_at: string | null;
  clients: { name: string; phone: string | null } | null;
  payments: { amount_kobo: number; status: string }[] | null;
}
interface Line { label: string; amount_kobo: number }

export default function InvoiceDetail() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const toast = useToast();
  const [saving, setSaving] = useState(false);

  const state = useLoad(async () => {
    const [i, l] = await Promise.all([
      supabase
        .from("invoices")
        .select("id, number, subtotal_kobo, vat_kobo, deposit_kobo, total_kobo, status, created_at, due_at, clients(name, phone), payments(amount_kobo, status)")
        .eq("id", id).maybeSingle(),
      supabase.from("invoice_lines").select("label, amount_kobo").eq("invoice_id", id),
    ]);
    const inv = must(i, "this invoice") as unknown as Inv | null;
    if (!inv) throw new Error("This invoice was deleted or you don't have access to it.");
    return { inv, lines: (must(l, "invoice lines") ?? []) as Line[] };
  });

  const title = state.data?.inv.number ?? "Invoice";

  if (!state.data) {
    return (
      <>
        <Stack.Screen options={{ title }} />
        <Screen><DataState state={state} rows={4}>{() => null}</DataState></Screen>
      </>
    );
  }

  const { inv, lines } = state.data;
  const client = inv.clients;
  const balance = balanceKobo(inv);
  const paymentsReceived = paidKobo(inv) - inv.deposit_kobo;
  const paid = inv.status === "paid";
  const wa = client?.phone
    ? waLink(client.phone, `Hello ${client.name}, invoice ${inv.number}. Balance due: ${formatNaira(balance)}. Thank you.`)
    : null;

  async function markPaid() {
    const ok = await confirm({
      title: `Mark ${inv.number} as paid?`,
      message: `Only do this once ${formatNaira(balance)} has reached your account. It will drop out of Outstanding.`,
      confirmLabel: "Mark as paid",
    });
    if (!ok) return;
    setSaving(true);
    const { error } = await supabase.from("invoices").update({ status: "paid" }).eq("id", id);
    setSaving(false);
    if (error) {
      showError("Couldn't update the invoice", friendly(error.message));
      return;
    }
    toast(`${inv.number} marked as paid`);
    state.reload();
  }

  return (
    <>
      <Stack.Screen options={{ title }} />
      <Screen
        refreshing={state.refreshing}
        onRefresh={state.refresh}
        footer={!paid ? (
          <>
            {wa ? (
              <Button title="Send reminder on WhatsApp" variant="secondary" icon={{ ios: "message.fill", android: "chat", web: "chat" }} onPress={() => Linking.openURL(wa)} />
            ) : null}
            <Button title="Mark as paid" icon={{ ios: "checkmark.circle.fill", android: "check_circle", web: "check_circle" }} loading={saving} onPress={markPaid} />
          </>
        ) : undefined}
      >
        <Text style={st.client}>{client?.name ?? "Client"}</Text>
        <Text style={[st.label, { color: statusColor(inv.status) }]}>
          {paid ? "Paid in full" : labelFor(inv.status)}
          {inv.due_at && !paid ? ` · due ${new Date(inv.due_at).toLocaleDateString("en-NG", { day: "numeric", month: "short" })}` : ""}
        </Text>
        <Text style={[st.balance, { color: paid ? c.accent : c.ink }]} numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.6}>
          {formatNaira(paid ? inv.total_kobo : balance)}
        </Text>
        <Text style={st.sub}>
          {paid ? "Total paid" : "Balance due"} · issued {new Date(inv.created_at).toLocaleDateString("en-NG", { day: "numeric", month: "short", year: "numeric" })}
        </Text>

        <FormSection title="Breakdown">
          {lines.map((l, i) => (
            <DetailRow key={i} label={l.label} value={formatNaira(l.amount_kobo)} />
          ))}
          {inv.vat_kobo > 0 ? <DetailRow label="VAT (7.5%)" value={formatNaira(inv.vat_kobo)} /> : null}
          <DetailRow label="Total" value={formatNaira(inv.total_kobo)} />
          {inv.deposit_kobo > 0 ? (
            <DetailRow label="Deposit received" value={<Text style={st.minus}>−{formatNaira(inv.deposit_kobo)}</Text>} />
          ) : null}
          {paymentsReceived > 0 ? (
            <DetailRow label="Payments received" value={<Text style={st.minus}>−{formatNaira(paymentsReceived)}</Text>} />
          ) : null}
          <DetailRow label="Balance due" value={formatNaira(balance)} bold last />
        </FormSection>
      </Screen>
    </>
  );
}

const st = StyleSheet.create({
  client: { fontSize: 17, fontWeight: "700", color: c.ink },
  label: { fontSize: 15, fontWeight: "800", marginTop: 12 },
  balance: { fontSize: 40, fontWeight: "800", letterSpacing: -0.8, fontVariant: ["tabular-nums"], marginTop: 2 },
  sub: { fontSize: 13, color: c.muted, marginBottom: 20 },
  minus: { fontSize: 15, fontWeight: "600", color: c.accent, fontVariant: ["tabular-nums"] },
});

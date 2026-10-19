import Link from "next/link";
import { notFound } from "next/navigation";
import { createServerClient } from "@/lib/supabase/server";
import { Naira, PageHeader, SectionTitle, StatusText } from "@/components/ui";
import { formatNaira } from "@/lib/money";
import { balanceKobo, paidKobo } from "@/features/invoices/balance";
import { waLink } from "@/lib/whatsapp";
import { MarkPaidButton } from "./MarkPaidButton";
import { PayButton } from "@/features/payments/PayButton";
import { DepositForm } from "@/features/invoices/DepositForm";

export default async function InvoiceDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const supabase = await createServerClient();

  const { data: inv } = await supabase
    .from("invoices")
    .select(
      "id, number, subtotal_kobo, vat_kobo, deposit_kobo, total_kobo, status, clients(name, phone), payments(amount_kobo, status)",
    )
    .eq("id", id)
    .maybeSingle();
  if (!inv) notFound();

  const { data: lines, error: linesError } = await supabase
    .from("invoice_lines")
    .select("label, amount_kobo")
    .eq("invoice_id", id);
  if (linesError) throw new Error("Couldn't load this invoice. Check your connection and try again.");

  const client = inv.clients as unknown as { name: string; phone: string | null } | null;
  const balance = balanceKobo(inv);
  const paymentsReceived = paidKobo(inv) - inv.deposit_kobo;

  const overdue = inv.status === "overdue";
  const wa =
    client?.phone &&
    waLink(
      client.phone,
      overdue
        ? `Hello ${client.name}, a friendly reminder that invoice ${inv.number} (balance ${formatNaira(balance)}) is now due. You can pay by card, transfer or USSD. Thank you.`
        : `Hello ${client.name}, here is invoice ${inv.number} from us. Balance due: ${formatNaira(balance)}. Thank you.`,
    );

  return (
    <div className="mx-auto max-w-lg">
      <PageHeader
        back={{ href: "/money", label: "Money" }}
        title={inv.number}
        subtitle={
          <span className="flex flex-wrap items-center gap-x-2">
            {client?.name ? <span className="font-semibold text-ink">{client.name}</span> : null}
            <StatusText value={inv.status} className="text-[13px]" />
          </span>
        }
        actions={
          <Link href={`/money/invoices/${inv.id}/print`} className="btn-outline btn-sm">
            Print or PDF
          </Link>
        }
      />

      <SectionTitle title="Items" />
      <dl className="list">
        {lines?.map((l, i) => (
          <div key={i} className="flex min-h-[52px] items-center justify-between gap-3 px-4 py-3 text-[15px]">
            <dt className="min-w-0 text-muted">{l.label}</dt>
            <dd className="whitespace-nowrap font-bold"><Naira kobo={l.amount_kobo} /></dd>
          </div>
        ))}
        {inv.vat_kobo > 0 && (
          <div className="flex min-h-[52px] items-center justify-between gap-3 px-4 py-3 text-[15px]">
            <dt className="text-muted">VAT (7.5%)</dt>
            <dd className="whitespace-nowrap font-bold"><Naira kobo={inv.vat_kobo} /></dd>
          </div>
        )}
        {inv.deposit_kobo > 0 && (
          <div className="flex min-h-[52px] items-center justify-between gap-3 px-4 py-3 text-[15px]">
            <dt className="text-muted">Deposit received</dt>
            <dd className="money whitespace-nowrap font-bold text-accent">−{formatNaira(inv.deposit_kobo)}</dd>
          </div>
        )}
        {paymentsReceived > 0 && (
          <div className="flex min-h-[52px] items-center justify-between gap-3 px-4 py-3 text-[15px]">
            <dt className="text-muted">Payments received</dt>
            <dd className="money whitespace-nowrap font-bold text-accent">−{formatNaira(paymentsReceived)}</dd>
          </div>
        )}
        <div className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1 bg-muted-bg/60 px-4 py-4">
          <dt className="text-[17px] font-extrabold">Balance due</dt>
          <dd className={`whitespace-nowrap text-2xl font-extrabold ${balance > 0 ? "text-ink" : "text-accent"}`}>
            <Naira kobo={balance} />
          </dd>
        </div>
      </dl>

      {inv.status !== "paid" && (
        <div className="mt-5 flex flex-col gap-2">
          <PayButton invoiceId={inv.id} />
          <DepositForm invoiceId={inv.id} />
        </div>
      )}
      <div className="mt-2 flex flex-col gap-2 sm:flex-row">
        {wa && (
          <a href={wa} target="_blank" rel="noopener" className="btn-outline flex-1">
            {overdue ? "Send reminder on WhatsApp" : "Send on WhatsApp"}
          </a>
        )}
        {inv.status !== "paid" && <MarkPaidButton invoiceId={inv.id} />}
      </div>
      <p className="hint mt-4 text-center">
        Clients can pay by card, bank transfer or USSD. Online payments mark the
        invoice paid automatically.
      </p>
    </div>
  );
}

import Link from "next/link";
import { notFound } from "next/navigation";
import { createServerClient } from "@/lib/supabase/server";
import { getMember } from "@/lib/auth";
import { formatNaira } from "@/lib/money";
import { IconBack } from "@/components/icons";
import { balanceKobo, paidKobo } from "@/features/invoices/balance";
import { PrintButton } from "./PrintButton";

export default async function InvoicePrintPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const member = await getMember();
  const supabase = await createServerClient();

  const { data: inv } = await supabase
    .from("invoices")
    .select(
      "id, number, subtotal_kobo, vat_kobo, deposit_kobo, total_kobo, status, created_at, due_at, clients(name, phone), payments(amount_kobo, status)",
    )
    .eq("id", id)
    .maybeSingle();
  if (!inv) notFound();

  const { data: lines } = await supabase
    .from("invoice_lines")
    .select("label, amount_kobo")
    .eq("invoice_id", id);

  const { data: company } = await supabase
    .from("companies")
    .select("name, city")
    .eq("id", member?.companyId ?? "")
    .maybeSingle();

  const client = inv.clients as unknown as { name: string; phone: string | null } | null;
  const co = company as { name: string; city: string | null } | null;
  const balance = balanceKobo(inv);
  const paymentsReceived = paidKobo(inv) - inv.deposit_kobo;

  return (
    <div className="mx-auto max-w-2xl">
      <div className="no-print mb-4 flex flex-wrap items-center justify-between gap-2 print:hidden">
        <Link href={`/money/invoices/${id}`} className="btn-outline btn-sm">
          <IconBack className="h-4 w-4" />
          Back to invoice
        </Link>
        <PrintButton />
      </div>

      <div className="rounded-2xl border border-line bg-white p-5 text-ink sm:p-8 print:rounded-none print:border-0 print:p-0">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <div className="flex items-center gap-2">
              <div aria-hidden="true" className="flex h-9 w-9 items-center justify-center rounded-lg bg-primary text-base font-bold text-white">
                {co?.name?.[0] ?? "M"}
              </div>
              <div className="text-lg font-extrabold">{co?.name ?? "Medja"}</div>
            </div>
            {co?.city && <div className="mt-1 text-[15px] text-muted">{co.city}, Nigeria</div>}
          </div>
          <div className="text-right">
            <div className="text-xl font-extrabold tracking-wide">INVOICE</div>
            <div className="text-[15px] font-semibold text-muted">{inv.number}</div>
            <div className="mt-1 text-[13px] text-muted">
              {new Date(inv.created_at).toLocaleDateString("en-NG", { day: "numeric", month: "long", year: "numeric" })}
            </div>
          </div>
        </div>

        <div className="mt-6 text-[15px]">
          <div className="text-muted">Bill to</div>
          <div className="font-bold">{client?.name}</div>
          {client?.phone && <div className="text-muted">{client.phone}</div>}
        </div>

        <table className="mt-6 w-full text-[15px]">
          <thead>
            <tr className="border-b border-line text-left text-[13px] font-semibold text-muted">
              <th scope="col" className="pb-2">Description</th>
              <th scope="col" className="pb-2 text-right">Amount</th>
            </tr>
          </thead>
          <tbody>
            {lines?.map((l, i) => (
              <tr key={i} className="border-b border-line">
                <td className="py-2">{l.label}</td>
                <td className="money whitespace-nowrap py-2 pl-4 text-right">{formatNaira(l.amount_kobo)}</td>
              </tr>
            ))}
          </tbody>
        </table>

        <div className="ml-auto mt-4 w-full max-w-xs text-[15px]">
          <div className="flex justify-between py-1">
            <span className="text-muted">Subtotal</span>
            <span className="money">{formatNaira(inv.subtotal_kobo)}</span>
          </div>
          {inv.vat_kobo > 0 && (
            <div className="flex justify-between py-1">
              <span className="text-muted">VAT (7.5%)</span>
              <span className="money">{formatNaira(inv.vat_kobo)}</span>
            </div>
          )}
          {inv.deposit_kobo > 0 && (
            <div className="flex justify-between py-1">
              <span className="text-muted">Deposit received</span>
              <span className="money text-accent">−{formatNaira(inv.deposit_kobo)}</span>
            </div>
          )}
          {paymentsReceived > 0 && (
            <div className="flex justify-between py-1">
              <span className="text-muted">Payments received</span>
              <span className="money text-accent">−{formatNaira(paymentsReceived)}</span>
            </div>
          )}
          <div className="mt-1 flex justify-between border-t border-line py-2 text-lg font-extrabold">
            <span>Balance due</span>
            <span className="money whitespace-nowrap">{formatNaira(balance)}</span>
          </div>
        </div>

        <p className="mt-8 text-center text-[13px] text-muted">
          Thank you for your business. Pay by card, bank transfer or USSD via the link we sent on WhatsApp.
        </p>
      </div>
    </div>
  );
}

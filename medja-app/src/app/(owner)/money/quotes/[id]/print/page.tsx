import Link from "next/link";
import { notFound } from "next/navigation";
import { createServerClient } from "@/lib/supabase/server";
import { getMember } from "@/lib/auth";
import { formatNaira } from "@/lib/money";
import { IconBack } from "@/components/icons";
import { PrintButton } from "@/app/(owner)/money/invoices/[id]/print/PrintButton";

export default async function QuotePrintPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const member = await getMember();
  const supabase = await createServerClient();

  const { data: quote } = await supabase
    .from("quotes")
    .select("id, total_kobo, status, created_at, clients(name, phone)")
    .eq("id", id)
    .maybeSingle();
  if (!quote) notFound();

  const { data: lines } = await supabase
    .from("quote_lines")
    .select("label, amount_kobo")
    .eq("quote_id", id);

  const { data: company } = await supabase
    .from("companies")
    .select("name, city")
    .eq("id", member?.companyId ?? "")
    .maybeSingle();

  const client = quote.clients as unknown as { name: string; phone: string | null } | null;
  const co = company as { name: string; city: string | null } | null;

  return (
    <div className="mx-auto max-w-2xl">
      <div className="no-print mb-4 flex flex-wrap items-center justify-between gap-2 print:hidden">
        <Link href={`/money/quotes/${id}`} className="btn-outline btn-sm">
          <IconBack className="h-4 w-4" />
          Back to quote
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
            <div className="text-xl font-extrabold tracking-wide">QUOTE</div>
            <div className="mt-1 text-[13px] text-muted">
              {new Date(quote.created_at).toLocaleDateString("en-NG", { day: "numeric", month: "long", year: "numeric" })}
            </div>
          </div>
        </div>

        <div className="mt-6 text-[15px]">
          <div className="text-muted">Prepared for</div>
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
                <td className="money whitespace-nowrap py-2 pl-4 text-right">{formatNaira(l.amount_kobo as number)}</td>
              </tr>
            ))}
          </tbody>
        </table>

        <div className="ml-auto mt-4 w-full max-w-xs text-[15px]">
          <div className="flex justify-between border-t border-line py-2 text-lg font-extrabold">
            <span>Total</span>
            <span className="money whitespace-nowrap">{formatNaira(quote.total_kobo)}</span>
          </div>
        </div>

        <p className="mt-8 text-center text-[13px] text-muted">
          Quote valid for 30 days. Reply on WhatsApp to book. Prices in naira.
        </p>
      </div>
    </div>
  );
}

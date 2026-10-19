import Link from "next/link";
import { notFound } from "next/navigation";
import { createServerClient } from "@/lib/supabase/server";
import { Naira, PageHeader, SectionTitle, StatusText } from "@/components/ui";
import { formatNaira } from "@/lib/money";
import { waLink } from "@/lib/whatsapp";
import { QuoteActions } from "@/features/quotes/QuoteActions";

export default async function QuoteDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const supabase = await createServerClient();

  const { data: quote } = await supabase
    .from("quotes")
    .select("id, total_kobo, status, clients(name, phone)")
    .eq("id", id)
    .maybeSingle();
  if (!quote) notFound();

  const { data: lines, error: linesError } = await supabase
    .from("quote_lines")
    .select("label, amount_kobo")
    .eq("quote_id", id);
  if (linesError) throw new Error("Couldn't load this quote. Check your connection and try again.");

  const client = quote.clients as unknown as { name: string; phone: string | null } | null;

  const wa =
    client?.phone &&
    waLink(
      client.phone,
      `Hello ${client.name}, here is your cleaning quote:\n${(lines ?? [])
        .map((l) => `• ${l.label}: ${formatNaira(l.amount_kobo as number)}`)
        .join("\n")}\n\nTotal: ${formatNaira(quote.total_kobo)}. Reply to book.`,
    );

  return (
    <div className="mx-auto max-w-lg">
      <PageHeader
        back={{ href: "/money/quotes", label: "Quotes" }}
        title={client?.name ? `Quote for ${client.name}` : "Quote"}
        subtitle={<StatusText value={quote.status} className="text-[13px]" />}
        actions={
          <Link href={`/money/quotes/${quote.id}/print`} className="btn-outline btn-sm">
            Print or PDF
          </Link>
        }
      />

      <SectionTitle title="Items" />
      <dl className="list">
        {lines?.map((l, i) => (
          <div key={i} className="flex min-h-[52px] items-center justify-between gap-3 px-4 py-3 text-[15px]">
            <dt className="min-w-0 text-muted">{l.label}</dt>
            <dd className="whitespace-nowrap font-bold"><Naira kobo={l.amount_kobo as number} /></dd>
          </div>
        ))}
        <div className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1 bg-muted-bg/60 px-4 py-4">
          <dt className="text-[17px] font-extrabold">Total</dt>
          <dd className="whitespace-nowrap text-2xl font-extrabold"><Naira kobo={quote.total_kobo} /></dd>
        </div>
      </dl>

      <div className="mt-5">
        <QuoteActions quoteId={quote.id} status={quote.status} />
      </div>
      {wa && (
        <a href={wa} target="_blank" rel="noopener" className="btn-outline mt-2 w-full">
          Send quote on WhatsApp
        </a>
      )}
    </div>
  );
}

import Link from "next/link";
import { createServerClient } from "@/lib/supabase/server";
import { Naira, EmptyState, PageHeader, StatusText } from "@/components/ui";
import { IconPlus } from "@/components/icons";

export default async function QuotesPage() {
  const supabase = await createServerClient();
  const { data: quotes, error } = await supabase
    .from("quotes")
    .select("id, total_kobo, status, created_at, clients(name)")
    .order("created_at", { ascending: false })
    .limit(30);
  if (error) throw new Error("Couldn't load quotes. Check your connection and try again.");

  return (
    <div className="mx-auto max-w-2xl">
      <PageHeader
        back={{ href: "/money", label: "Money" }}
        title="Quotes"
        subtitle="Price a job, send it on WhatsApp, turn it into an invoice."
        actions={<Link href="/money/quotes/new" className="btn-primary rounded-full"><IconPlus className="h-4 w-4" />New quote</Link>}
      />

      {!quotes?.length ? (
        <EmptyState
          title="No quotes yet"
          hint="Build a quote from your price guide and send it on WhatsApp."
          action={{ href: "/money/quotes/new", label: "New quote" }}
        />
      ) : (
        <ul className="list">
          {quotes.map((q) => {
            const client = q.clients as unknown as { name: string } | null;
            return (
              <li key={q.id}>
                <Link href={`/money/quotes/${q.id}`} className="list-row">
                  <span className="min-w-0 flex-1">
                    <span className="block truncate font-bold">{client?.name ?? "Client"}</span>
                    <span className="block text-[13px] text-muted">
                      {new Date(q.created_at).toLocaleDateString("en-NG", { day: "numeric", month: "short" })}
                    </span>
                  </span>
                  <span className="flex flex-col items-end gap-0.5">
                    <span className="whitespace-nowrap text-[15px] font-bold"><Naira kobo={q.total_kobo} /></span>
                    <StatusText value={q.status} />
                  </span>
                </Link>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}

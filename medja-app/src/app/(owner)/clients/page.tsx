import Link from "next/link";
import { createServerClient } from "@/lib/supabase/server";
import { getMember } from "@/lib/auth";
import { EmptyState, PageHeader, StatusText } from "@/components/ui";
import { IconChevron, IconPlus } from "@/components/icons";

export default async function ClientsPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string }>;
}) {
  const { q } = await searchParams;
  await getMember();
  const supabase = await createServerClient();

  let query = supabase
    .from("clients")
    .select("id, name, phone, kind")
    .order("created_at", { ascending: false });
  if (q?.trim()) {
    const term = `%${q.trim()}%`;
    query = query.or(`name.ilike.${term},phone.ilike.${term}`);
  }
  const { data: clients, error } = await query;
  if (error) throw new Error("Couldn't load clients. Check your connection and try again.");

  return (
    <div className="mx-auto max-w-3xl">
      <PageHeader
        title="Clients"
        subtitle={clients?.length ? `${clients.length} client${clients.length === 1 ? "" : "s"}${q?.trim() ? " found" : ""}` : undefined}
        actions={<Link href="/clients/new" className="btn-primary rounded-full"><IconPlus className="h-4 w-4" />New client</Link>}
      />

      <form className="mb-4" action="/clients" role="search">
        <label htmlFor="client-q" className="sr-only">Search clients</label>
        <input
          id="client-q"
          type="search"
          name="q"
          defaultValue={q ?? ""}
          placeholder="Search by name or phone"
          autoComplete="off"
          enterKeyHint="search"
          className="field"
        />
      </form>

      {!clients?.length ? (
        <EmptyState
          title={q ? "No matches" : "No clients yet"}
          hint={q ? "Try a different name or phone number." : "Add your first client to start booking jobs."}
          action={q ? { href: "/clients", label: "Clear search" } : { href: "/clients/new", label: "Add a client" }}
        />
      ) : (
        <ul className="list">
          {clients.map((c) => (
            <li key={c.id}>
              <Link href={`/clients/${c.id}`} className="list-row">
                <span className="min-w-0 flex-1">
                  <span className="block truncate font-bold">{c.name}</span>
                  <span className="block truncate text-[13px] text-muted">{c.phone ?? "No phone"}</span>
                </span>
                <StatusText value={c.kind} className="whitespace-nowrap" />
                <IconChevron className="h-4 w-4 flex-none text-muted" />
              </Link>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

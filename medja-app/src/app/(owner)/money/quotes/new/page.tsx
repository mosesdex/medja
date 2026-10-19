import { createServerClient } from "@/lib/supabase/server";
import { QuoteForm } from "./QuoteForm";
import { EmptyState, PageHeader } from "@/components/ui";

export default async function NewQuotePage() {
  const supabase = await createServerClient();
  const { data: clients } = await supabase.from("clients").select("id, name").order("name");
  const { data: templates } = await supabase
    .from("quote_templates")
    .select("label, floor_kobo")
    .order("position");

  return (
    <div className="mx-auto max-w-lg">
      <PageHeader back={{ href: "/money/quotes", label: "Quotes" }} title="New quote" />
      {!clients?.length ? (
        <EmptyState title="Add a client first" hint="Quotes need a client." action={{ href: "/clients/new", label: "Add a client" }} />
      ) : (
        <QuoteForm
          clients={clients}
          templates={(templates ?? []) as { label: string; floor_kobo: number }[]}
        />
      )}
    </div>
  );
}

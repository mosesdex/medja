import { createServerClient } from "@/lib/supabase/server";
import { InvoiceForm } from "./InvoiceForm";
import { EmptyState, PageHeader } from "@/components/ui";

export default async function NewInvoicePage({
  searchParams,
}: {
  searchParams: Promise<{ job?: string }>;
}) {
  const { job } = await searchParams;
  const supabase = await createServerClient();
  const { data: clients } = await supabase.from("clients").select("id, name").order("name");

  let defaultClientId: string | undefined;
  if (job) {
    const { data: jobRow } = await supabase
      .from("jobs")
      .select("client_id")
      .eq("id", job)
      .maybeSingle();
    defaultClientId = (jobRow as { client_id: string } | null)?.client_id;
  }

  return (
    <div className="mx-auto max-w-lg">
      <PageHeader back={{ href: "/money", label: "Money" }} title="New invoice" />
      {!clients?.length ? (
        <EmptyState title="Add a client first" hint="Invoices need a client." action={{ href: "/clients/new", label: "Add a client" }} />
      ) : (
        <InvoiceForm clients={clients} jobId={job} defaultClientId={defaultClientId} />
      )}
    </div>
  );
}

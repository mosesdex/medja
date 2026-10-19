import { notFound } from "next/navigation";
import { createServerClient } from "@/lib/supabase/server";
import { BookingForm } from "./BookingForm";

export default async function BookingPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const supabase = await createServerClient();
  const { data, error } = await supabase.rpc("company_by_slug", { p_slug: slug });
  if (error) throw new Error("Couldn't load this booking page. Check your connection and try again.");
  const company = (data as { id: string; name: string }[] | null)?.[0];
  if (!company) notFound();

  return (
    <main className="mx-auto flex min-h-dvh w-full max-w-md flex-col justify-center gap-6 px-4 py-10 sm:px-6">
      <div className="text-center">
        <div
          aria-hidden="true"
          className="mx-auto mb-3 flex h-14 w-14 items-center justify-center rounded-2xl bg-primary text-2xl font-extrabold text-white"
        >
          {company.name[0]}
        </div>
        <h1 className="text-3xl font-extrabold leading-tight">{company.name}</h1>
        <p className="mt-2 text-[15px] text-muted">
          Request a cleaning. We&apos;ll confirm your appointment on WhatsApp.
        </p>
      </div>
      <BookingForm slug={slug} />
      <p className="text-center text-[13px] text-muted">Powered by Medja</p>
    </main>
  );
}

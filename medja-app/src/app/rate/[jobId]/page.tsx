import { createServerClient } from "@/lib/supabase/server";
import { RatingForm } from "./RatingForm";

export default async function RatePage({
  params,
}: {
  params: Promise<{ jobId: string }>;
}) {
  const { jobId } = await params;
  const supabase = await createServerClient();
  const { data, error } = await supabase.rpc("job_for_rating", { p_job_id: jobId });
  if (error) throw new Error("Couldn't load this page. Check your connection and try again.");
  const clientName = (data as { client_name: string }[] | null)?.[0]?.client_name;

  return (
    <main className="mx-auto flex min-h-dvh w-full max-w-md flex-col justify-center gap-6 px-4 py-10 sm:px-6">
      <div className="text-center">
        <div
          aria-hidden="true"
          className="mx-auto mb-3 flex h-14 w-14 items-center justify-center rounded-2xl bg-primary text-2xl font-extrabold text-white"
        >
          M
        </div>
        <h1 className="text-3xl font-extrabold leading-tight">
          {clientName ? `Hi ${clientName}` : "Rate your cleaning"}
        </h1>
        <p className="mt-2 text-[15px] text-muted">Tell us how we did. It takes a few seconds.</p>
      </div>
      <RatingForm jobId={jobId} />
      <p className="text-center text-[13px] text-muted">Powered by Medja</p>
    </main>
  );
}

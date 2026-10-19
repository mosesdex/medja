import { notFound } from "next/navigation";
import { createServerClient } from "@/lib/supabase/server";
import { getMember } from "@/lib/auth";
import { PageHeader, SectionTitle, StatusText } from "@/components/ui";
import { formatNaira } from "@/lib/money";
import { waLink } from "@/lib/whatsapp";
import { vettingProgress, VETTING_CHECKLIST } from "@/features/staff/vetting";
import { VettingControl } from "@/features/staff/VettingControl";
import { DocUpload } from "@/features/staff/DocUpload";

export default async function StaffDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const member = await getMember();
  const supabase = await createServerClient();
  const { data: s } = await supabase
    .from("staff_profiles")
    .select("*")
    .eq("id", id)
    .maybeSingle();
  if (!s) notFound();

  const { data: ratings, error: ratingsError } = await supabase
    .from("ratings")
    .select("stars")
    .eq("staff_id", id);
  if (ratingsError) throw new Error("Couldn't load this staff member. Check your connection and try again.");
  const ratingCount = ratings?.length ?? 0;
  const avgStars =
    ratingCount > 0
      ? (ratings!.reduce((sum, r) => sum + (r.stars as number), 0) / ratingCount).toFixed(1)
      : null;

  const prog = vettingProgress(s);
  const firstName = String(s.name).split(/\s+/)[0];
  const shareMsg = `Your cleaner today is ${firstName} from our team — vetted with ID and guarantor on record. They will arrive shortly.`;
  const wa = s.phone ? waLink(s.phone, shareMsg) : null;

  return (
    <div className="mx-auto max-w-2xl">
      <PageHeader
        back={{ href: "/staff", label: "Staff" }}
        title={s.name}
        subtitle={
          <span className="flex flex-wrap items-center gap-x-2">
            <span>{[s.role_title, s.phone].filter(Boolean).join(" · ") || "No phone number"}</span>
            <span aria-hidden="true">·</span>
            <StatusText value={s.vetting_status ?? "pending"} className="text-[13px]" />
          </span>
        }
      />

      <ul className="list">
        <li className="flex min-h-[60px] items-center justify-between gap-3 px-4 py-3">
          <span className="font-bold">Vetting status</span>
          <VettingControl staffId={s.id} status={s.vetting_status} />
        </li>
        {avgStars && (
          <li className="flex min-h-[60px] items-center justify-between gap-3 px-4 py-3">
            <span className="font-bold">Client rating</span>
            <span className="whitespace-nowrap text-right">
              <span className="money text-[17px] font-extrabold text-amber">
                <span aria-hidden="true">★ </span>{avgStars}
                <span className="sr-only"> out of 5</span>
              </span>
              <span className="ml-1 text-[13px] font-semibold text-muted">
                ({ratingCount} review{ratingCount > 1 ? "s" : ""})
              </span>
            </span>
          </li>
        )}
        <li className="flex min-h-[60px] items-center justify-between gap-3 px-4 py-3">
          <span className="font-bold">Pay</span>
          <span className="money text-right text-[15px] font-semibold">
            {s.pay_kobo ? `${formatNaira(s.pay_kobo)} ${String(s.pay_basis).replace("_", " ")}` : "Not set"}
          </span>
        </li>
      </ul>

      <section>
        <SectionTitle title="Vetting record" detail={`${prog.done} of ${prog.total} done`} />
        <div className="card p-4">
          <div
            className="mb-2 h-2 overflow-hidden rounded-full bg-muted-bg"
            role="progressbar"
            aria-label="Vetting record complete"
            aria-valuemin={0}
            aria-valuemax={prog.total}
            aria-valuenow={prog.done}
          >
            <div className="h-full rounded-full bg-accent" style={{ width: `${(prog.done / prog.total) * 100}%` }} />
          </div>
          <dl className="divide-y divide-line text-[15px]">
            {VETTING_CHECKLIST.map((c) => {
              const val = s[c.key as keyof typeof s];
              return (
                <div key={c.key} className="flex min-h-[44px] items-center justify-between gap-3 py-2">
                  <dt className="text-muted">{c.label}</dt>
                  <dd className={val ? "font-semibold text-accent" : "text-muted"}>
                    {val ? "Yes" : "Not yet"}
                  </dd>
                </div>
              );
            })}
            <div className="flex min-h-[44px] items-center justify-between gap-3 py-2">
              <dt className="text-muted">Guarantor</dt>
              <dd className="min-w-0 text-right font-semibold">
                {s.guarantor_name ?? "Not added"}
                {s.guarantor_phone ? ` · ${s.guarantor_phone}` : ""}
              </dd>
            </div>
          </dl>
        </div>
      </section>

      <section>
        <SectionTitle title="Documents" />
        <div className="card px-4 py-2">
          <p className="hint mt-1">Stored privately. Only your company can see them.</p>
          <div className="divide-y divide-line">
            <DocUpload staffId={s.id} companyId={member!.companyId} field="photo_path" label="Staff photo" done={Boolean(s.photo_path)} />
            <DocUpload staffId={s.id} companyId={member!.companyId} field="nin_doc_path" label="NIN / ID document" done={Boolean(s.nin_doc_path)} />
            <DocUpload staffId={s.id} companyId={member!.companyId} field="guarantor_id_path" label="Guarantor ID" done={Boolean(s.guarantor_id_path)} />
          </div>
        </div>
      </section>

      {wa && (
        <a href={wa} target="_blank" rel="noopener" className="btn-outline mt-6 w-full">
          Share verified profile with a client
          <span className="sr-only"> (opens WhatsApp)</span>
        </a>
      )}
    </div>
  );
}

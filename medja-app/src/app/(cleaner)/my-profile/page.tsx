import { getMember } from "@/lib/auth";
import { createServerClient } from "@/lib/supabase/server";
import { PageHeader, StatusText } from "@/components/ui";
import { SignOutButton } from "@/components/SignOutButton";

export default async function MyProfilePage() {
  const member = await getMember();
  const supabase = await createServerClient();
  const { data: staff, error } = await supabase
    .from("staff_profiles")
    .select("name, role_title, phone, vetting_status")
    .eq("user_id", member?.userId ?? "")
    .maybeSingle();
  if (error) throw new Error("Couldn't load your profile. Check your connection and try again.");

  const s = staff as {
    name: string;
    role_title: string;
    phone: string | null;
    vetting_status: string;
  } | null;

  return (
    <div className="mx-auto max-w-2xl">
      <PageHeader title="My profile" />
      <dl className="list">
        <Row k="Name" v={s?.name ?? member?.name ?? "Not set"} />
        <Row k="Role" v={s?.role_title ?? "Cleaner"} />
        <Row k="Phone" v={s?.phone ?? "Not given"} />
        {s && (
          <Row
            k="Vetting"
            v={<StatusText value={s.vetting_status === "vetted" ? "vetted" : "pending"} className="text-[15px]" />}
          />
        )}
      </dl>
      <p className="mt-4 text-[15px] text-muted">To change these details, ask your manager.</p>
      <SignOutButton className="btn-danger mt-8 w-full" />
    </div>
  );
}

function Row({ k, v }: { k: string; v: React.ReactNode }) {
  return (
    <div className="flex min-h-[52px] items-start justify-between gap-4 px-4 py-3">
      <dt className="shrink-0 text-[15px] text-muted">{k}</dt>
      <dd className="min-w-0 break-words text-right text-[15px] font-semibold">{v}</dd>
    </div>
  );
}

import { requireRole } from "@/lib/auth";
import { createServerClient } from "@/lib/supabase/server";
import { OwnerNav } from "@/components/OwnerNav";

export default async function OwnerLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const member = await requireRole("owner", "supervisor", "accountant");
  const supabase = await createServerClient();
  const { data: company } = await supabase.from("companies").select("name").eq("id", member.companyId).maybeSingle();

  return (
    <div className="md:flex">
      <OwnerNav companyName={(company as { name: string } | null)?.name ?? "Your company"} memberName={member.name} role={member.role} />
      <main className="min-h-dvh min-w-0 flex-1 px-4 pb-28 pt-5 md:px-8 md:pb-10 md:pt-8 print:p-0">
        {children}
      </main>
    </div>
  );
}

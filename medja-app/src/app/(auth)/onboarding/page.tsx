import { redirect } from "next/navigation";
import { getUser, getMember } from "@/lib/auth";
import { OnboardingWizard } from "@/features/company/OnboardingWizard";

export default async function OnboardingPage() {
  const user = await getUser();
  if (!user) redirect("/login");
  const member = await getMember();
  if (member) redirect("/dashboard");

  return (
    <main className="mx-auto flex min-h-dvh w-full max-w-md flex-col justify-center px-4 py-10 sm:px-6">
      <div className="mb-6 flex items-center gap-2">
        <div
          aria-hidden="true"
          className="flex h-9 w-9 items-center justify-center rounded-lg bg-primary text-base font-extrabold text-white"
        >
          M
        </div>
        <span className="text-lg font-extrabold">Medja</span>
      </div>
      <OnboardingWizard />
    </main>
  );
}

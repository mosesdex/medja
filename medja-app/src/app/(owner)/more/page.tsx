import Link from "next/link";
import { requireMember } from "@/lib/auth";
import { IconChevron, IconClients, IconReports, IconSettings } from "@/components/icons";
import { SignOutButton } from "@/components/SignOutButton";

/** Phone-only hub for sections that don't fit in the bottom bar. */
export default async function MorePage() {
  const member = await requireMember();
  const links = [
    { href: "/clients", label: "Clients", hint: "Homes and businesses you clean for", Icon: IconClients, tint: "bg-violet" },
    { href: "/reports", label: "Reports", hint: "Revenue, top clients and ratings", Icon: IconReports, tint: "bg-accent" },
    ...(member.role === "owner"
      ? [{ href: "/settings", label: "Settings", hint: "Company, booking link and plan", Icon: IconSettings, tint: "bg-ink" }]
      : []),
  ];

  return (
    <div className="mx-auto max-w-xl">
      <h1 className="text-3xl font-extrabold">More</h1>
      <div className="card mt-4 flex items-center gap-3 p-4">
        <span className="flex h-11 w-11 items-center justify-center rounded-full bg-primary-soft text-base font-extrabold text-primary">
          {member.name.split(/\s+/).slice(0, 2).map((w) => w[0]).join("").toUpperCase()}
        </span>
        <div className="min-w-0">
          <div className="truncate font-bold">{member.name}</div>
          <div className="text-[13px] capitalize text-muted">{member.role}</div>
        </div>
      </div>

      <ul className="list mt-6">
        {links.map(({ href, label, hint, Icon, tint }) => (
          <li key={href}>
            <Link href={href} className="list-row">
              <span className={`flex h-8 w-8 items-center justify-center rounded-lg text-white ${tint}`}><Icon className="h-4 w-4" /></span>
              <span className="min-w-0 flex-1">
                <span className="block font-bold">{label}</span>
                <span className="block truncate text-[13px] text-muted">{hint}</span>
              </span>
              <IconChevron className="h-4 w-4 text-muted" />
            </Link>
          </li>
        ))}
      </ul>

      <div className="card mt-8 p-1">
        <SignOutButton className="flex min-h-[48px] w-full items-center justify-center gap-2 rounded-xl text-[15px] font-bold text-danger hover:bg-danger-soft" />
      </div>
    </div>
  );
}

"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  IconClients, IconHome, IconJobs, IconMoney, IconMore, IconReports, IconSettings, IconStaff,
} from "@/components/icons";
import { SignOutButton } from "@/components/SignOutButton";

type Item = { href: string; label: string; Icon: (p: { className?: string }) => React.ReactElement; ownerOnly?: boolean };

const ITEMS: Item[] = [
  { href: "/dashboard", label: "Home", Icon: IconHome },
  { href: "/jobs", label: "Jobs", Icon: IconJobs },
  { href: "/money", label: "Money", Icon: IconMoney },
  { href: "/staff", label: "Staff", Icon: IconStaff },
  { href: "/clients", label: "Clients", Icon: IconClients },
  { href: "/reports", label: "Reports", Icon: IconReports },
  { href: "/settings", label: "Settings", Icon: IconSettings, ownerOnly: true },
];

// Phone bottom bar: four sections plus More (Clients, Reports, Settings, Sign out).
const PHONE = ["/dashboard", "/jobs", "/money", "/staff"];
const UNDER_MORE = ["/clients", "/reports", "/settings", "/more"];

function isActive(path: string, href: string) {
  return path === href || path.startsWith(href + "/");
}

export function OwnerNav({ companyName, memberName, role }: { companyName: string; memberName: string; role: string }) {
  const path = usePathname();
  const items = ITEMS.filter((i) => !i.ownerOnly || role === "owner");
  const moreActive = UNDER_MORE.some((h) => isActive(path, h));

  return (
    <>
      {/* Desktop / tablet sidebar */}
      <nav aria-label="Main" className="no-print sticky top-0 hidden h-dvh w-60 shrink-0 flex-col border-r border-line bg-white px-3 py-5 md:flex">
        <Link href="/dashboard" className="mb-6 flex items-center gap-2.5 px-2">
          <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-primary text-base font-extrabold text-white">M</span>
          <span className="min-w-0">
            <span className="block text-[15px] font-extrabold leading-tight">Medja</span>
            <span className="block truncate text-[13px] text-muted">{companyName}</span>
          </span>
        </Link>
        <ul className="flex flex-col gap-0.5">
          {items.map(({ href, label, Icon }) => {
            const active = isActive(path, href);
            return (
              <li key={href}>
                <Link
                  href={href}
                  aria-current={active ? "page" : undefined}
                  className={`flex min-h-[44px] items-center gap-3 rounded-xl px-3 text-[15px] font-semibold transition-colors ${
                    active ? "bg-primary-soft text-primary" : "text-muted hover:bg-muted-bg hover:text-ink"
                  }`}
                >
                  <Icon />
                  {label}
                </Link>
              </li>
            );
          })}
        </ul>
        <div className="mt-auto border-t border-line pt-4">
          <div className="mb-2 px-3">
            <div className="truncate text-sm font-bold">{memberName}</div>
            <div className="text-[13px] capitalize text-muted">{role}</div>
          </div>
          <SignOutButton />
        </div>
      </nav>

      {/* Phone bottom bar */}
      <nav
        aria-label="Main"
        className="no-print fixed inset-x-0 bottom-0 z-40 grid grid-cols-5 border-t border-line bg-white/95 pb-[env(safe-area-inset-bottom)] backdrop-blur md:hidden"
      >
        {items.filter((i) => PHONE.includes(i.href)).map(({ href, label, Icon }) => {
          const active = isActive(path, href);
          return (
            <Link
              key={href}
              href={href}
              aria-current={active ? "page" : undefined}
              className={`flex min-h-[56px] flex-col items-center justify-center gap-1 text-xs font-semibold ${active ? "text-primary" : "text-muted"}`}
            >
              <Icon />
              {label}
            </Link>
          );
        })}
        <Link
          href="/more"
          aria-current={moreActive ? "page" : undefined}
          className={`flex min-h-[56px] flex-col items-center justify-center gap-1 text-xs font-semibold ${moreActive ? "text-primary" : "text-muted"}`}
        >
          <IconMore />
          More
        </Link>
      </nav>
    </>
  );
}

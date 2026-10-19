"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { IconChecklist, IconMoney, IconUser } from "@/components/icons";

const ITEMS = [
  { href: "/my-jobs", label: "My jobs", Icon: IconChecklist },
  { href: "/my-pay", label: "My pay", Icon: IconMoney },
  { href: "/my-profile", label: "Profile", Icon: IconUser },
];

export function CleanerNav() {
  const path = usePathname();
  return (
    <nav
      aria-label="Main"
      className="no-print fixed inset-x-0 bottom-0 z-40 grid grid-cols-3 border-t border-line bg-white/95 pb-[env(safe-area-inset-bottom)] backdrop-blur"
    >
      {ITEMS.map(({ href, label, Icon }) => {
        const active = path === href || path.startsWith(href + "/");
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
    </nav>
  );
}

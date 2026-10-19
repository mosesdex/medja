import Link from "next/link";
import { formatNaira } from "@/lib/money";
import { IconBack } from "@/components/icons";

/** Status / kind colours — one map for the whole web app (mirrors medja-native theme). */
const TONE: Record<string, { pill: string; text: string; dot: string }> = {
  residential: { pill: "bg-primary-soft text-primary", text: "text-primary", dot: "bg-primary" },
  commercial: { pill: "bg-violet-soft text-violet", text: "text-violet", dot: "bg-violet" },
  post_construction: { pill: "bg-amber-soft text-amber", text: "text-amber", dot: "bg-amber" },
  developer: { pill: "bg-amber-soft text-amber", text: "text-amber", dot: "bg-amber" },
  booked: { pill: "bg-muted-bg text-slate-600", text: "text-muted", dot: "bg-muted" },
  en_route: { pill: "bg-primary-soft text-primary", text: "text-primary", dot: "bg-primary" },
  in_progress: { pill: "bg-amber-soft text-amber", text: "text-amber", dot: "bg-amber" },
  done: { pill: "bg-accent-soft text-accent", text: "text-accent", dot: "bg-accent" },
  invoiced: { pill: "bg-primary-soft text-primary", text: "text-primary", dot: "bg-primary" },
  paid: { pill: "bg-accent-soft text-accent", text: "text-accent", dot: "bg-accent" },
  draft: { pill: "bg-muted-bg text-slate-600", text: "text-muted", dot: "bg-muted" },
  sent: { pill: "bg-primary-soft text-primary", text: "text-primary", dot: "bg-primary" },
  accepted: { pill: "bg-accent-soft text-accent", text: "text-accent", dot: "bg-accent" },
  balance_due: { pill: "bg-danger-soft text-danger", text: "text-danger", dot: "bg-danger" },
  overdue: { pill: "bg-danger-soft text-danger", text: "text-danger", dot: "bg-danger" },
  vetted: { pill: "bg-accent-soft text-accent", text: "text-accent", dot: "bg-accent" },
  pending: { pill: "bg-amber-soft text-amber", text: "text-amber", dot: "bg-amber" },
  rejected: { pill: "bg-danger-soft text-danger", text: "text-danger", dot: "bg-danger" },
};
const FALLBACK = { pill: "bg-muted-bg text-slate-600", text: "text-muted", dot: "bg-muted" };

const LABELS: Record<string, string> = {
  post_construction: "Post-construction",
  in_progress: "In progress",
  balance_due: "Balance due",
  en_route: "En route",
};

export function labelFor(value: string): string {
  return LABELS[value] ?? value.charAt(0).toUpperCase() + value.slice(1).replace(/_/g, " ");
}

export function statusDot(value: string): string {
  return (TONE[value] ?? FALLBACK).dot;
}

/** Status as a pill (tables, dense rows). */
export function Badge({ value }: { value: string }) {
  return <span className={`badge ${(TONE[value] ?? FALLBACK).pill}`}>{labelFor(value)}</span>;
}

/** Status as coloured text (list rows), the default. */
export function StatusText({ value, className = "" }: { value: string; className?: string }) {
  return <span className={`text-2xs font-bold ${(TONE[value] ?? FALLBACK).text} ${className}`}>{labelFor(value)}</span>;
}

export function Naira({ kobo }: { kobo: number | null | undefined }) {
  return <span className="money">{formatNaira(kobo ?? 0)}</span>;
}

/**
 * Page title row. Top-level pages: large title + one primary action.
 * Detail pages: pass `back` for an accessible back link to the real parent.
 */
export function PageHeader({
  title,
  subtitle,
  back,
  actions,
}: {
  title: string;
  subtitle?: React.ReactNode;
  back?: { href: string; label: string };
  actions?: React.ReactNode;
}) {
  return (
    <header className="mb-6">
      {back ? (
        <Link href={back.href} className="no-print -ml-1 mb-2 inline-flex min-h-[36px] items-center gap-1 rounded-lg pr-2 text-[15px] font-semibold text-primary hover:underline">
          <IconBack className="h-4 w-4" />
          {back.label}
        </Link>
      ) : null}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="min-w-0">
          <h1 className={`${back ? "text-2xl" : "text-3xl"} font-extrabold leading-tight`}>{title}</h1>
          {subtitle ? <div className="mt-1 text-[15px] text-muted">{subtitle}</div> : null}
        </div>
        {actions ? <div className="no-print flex flex-wrap gap-2">{actions}</div> : null}
      </div>
    </header>
  );
}

export function SectionTitle({ title, detail }: { title: string; detail?: React.ReactNode }) {
  return (
    <h2 className="section-title">
      <span>{title}</span>
      {detail ? <span className="text-[13px] font-semibold text-muted">{detail}</span> : null}
    </h2>
  );
}

export function StatTile({
  label,
  value,
  tone = "default",
}: {
  label: string;
  value: string;
  tone?: "default" | "green" | "amber";
}) {
  const color = tone === "green" ? "text-accent" : tone === "amber" ? "text-amber" : "text-ink";
  return (
    <div className="card min-w-0 p-4">
      <div className="text-[13px] font-semibold text-muted">{label}</div>
      {/* Money shrinks with the viewport rather than clipping (₦2,520,000 fits a half-width phone tile). */}
      <div className={`money mt-1 whitespace-nowrap text-[clamp(1.05rem,4.8vw,1.5rem)] font-extrabold leading-tight ${color}`}>{value}</div>
    </div>
  );
}

/** Empty list: what this is for, and the next step. */
export function EmptyState({
  title,
  hint,
  action,
}: {
  title: string;
  hint?: string;
  action?: { href: string; label: string };
}) {
  return (
    <div className="card flex flex-col items-center gap-1.5 px-6 py-10 text-center">
      <div className="text-base font-bold">{title}</div>
      {hint ? <div className="max-w-sm text-[15px] text-muted">{hint}</div> : null}
      {action ? <Link href={action.href} className="btn-secondary mt-3">{action.label}</Link> : null}
    </div>
  );
}

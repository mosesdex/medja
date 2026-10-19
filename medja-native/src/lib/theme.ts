/**
 * Medja brand tokens, shared across native screens.
 * Spec: docs/design/medja-design-system.md
 */
export const c = {
  primary: "#2563EB",
  primaryDark: "#1D4ED8",
  primarySoft: "#EFF6FF",
  // accent/amber are dark enough for small text on white (≥4.5:1).
  accent: "#047857",
  accentSoft: "#ECFDF5",
  ink: "#0F172A",
  muted: "#64748B",
  mutedBg: "#F1F5F9",
  line: "#E2E8F0",
  bg: "#F8FAFC",
  card: "#FFFFFF",
  danger: "#DC2626",
  dangerSoft: "#FEF2F2",
  amber: "#B45309",
  amberSoft: "#FFFBEB",
  violet: "#7C3AED",
  violetSoft: "#F5F3FF",
  white: "#FFFFFF",
};

/** Colour for every status / kind value. One map for the whole app. */
export const badgeStyle: Record<string, { bg: string; fg: string }> = {
  // job types
  residential: { bg: c.primarySoft, fg: c.primary },
  commercial: { bg: c.violetSoft, fg: c.violet },
  post_construction: { bg: c.amberSoft, fg: c.amber },
  // client kinds
  developer: { bg: c.amberSoft, fg: c.amber },
  // job status
  booked: { bg: c.mutedBg, fg: c.muted },
  en_route: { bg: c.primarySoft, fg: c.primary },
  in_progress: { bg: c.amberSoft, fg: c.amber },
  done: { bg: c.accentSoft, fg: c.accent },
  invoiced: { bg: c.primarySoft, fg: c.primary },
  paid: { bg: c.accentSoft, fg: c.accent },
  // invoice / quote status
  draft: { bg: c.mutedBg, fg: c.muted },
  accepted: { bg: c.accentSoft, fg: c.accent },
  balance_due: { bg: c.dangerSoft, fg: c.danger },
  overdue: { bg: c.dangerSoft, fg: c.danger },
  // vetting
  vetted: { bg: c.accentSoft, fg: c.accent },
  pending: { bg: c.amberSoft, fg: c.amber },
  rejected: { bg: c.dangerSoft, fg: c.danger },
};

export const badgeLabel: Record<string, string> = {
  post_construction: "Post-construction",
  in_progress: "In progress",
  balance_due: "Balance due",
  en_route: "En route",
};

/** Human label for any status / kind value. */
export function labelFor(value: string): string {
  return badgeLabel[value] ?? value.charAt(0).toUpperCase() + value.slice(1).replace(/_/g, " ");
}

export const JOB_TYPES = [
  { value: "residential", label: "Residential" },
  { value: "commercial", label: "Commercial" },
  { value: "post_construction", label: "Post-construction" },
] as const;

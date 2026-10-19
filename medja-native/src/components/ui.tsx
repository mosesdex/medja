import React from "react";
import { View, Text, Pressable, StyleSheet } from "react-native";
import { SymbolView } from "expo-symbols";
import { c, badgeStyle, labelFor } from "@/lib/theme";

/**
 * Medja shared UI. Spec: docs/design/medja-design-system.md
 * Navigation + list primitives live here; form, state and layout pieces in
 * ./kit, toasts and confirmations in ./feedback (all re-exported below).
 */

/** Rounded primary action with a leading "+" (44pt tall). */
export function PillButton({ label, onPress }: { label: string; onPress: () => void }) {
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={label}
      hitSlop={6}
      style={({ pressed }) => [s.pill, pressed && { backgroundColor: c.primaryDark }]}
    >
      <SymbolView name={{ ios: "plus", android: "add", web: "add" }} tintColor={c.white} size={16} weight="bold" />
      <Text style={s.pillText}>{label}</Text>
    </Pressable>
  );
}

/** Top-level tab title with an optional primary action on the right. */
export function ScreenHeader({ title, action }: { title: string; action?: { label: string; onPress: () => void } }) {
  return (
    <View style={s.screenHead}>
      <Text style={s.screenTitle} accessibilityRole="header" numberOfLines={1}>{title}</Text>
      {action ? <PillButton label={action.label} onPress={action.onPress} /> : null}
    </View>
  );
}

/** Small heading above a group of rows, with optional right-hand detail. */
export function SectionLabel({ title, detail }: { title: string; detail?: string }) {
  return (
    <View style={s.sectionLabel}>
      <Text style={s.sectionLabelText} accessibilityRole="header">{title}</Text>
      {detail ? <Text style={s.sectionDetail}>{detail}</Text> : null}
    </View>
  );
}

/**
 * One row of an inset grouped list. Consecutive rows join into a single
 * rounded block: pass `first` / `last` for the ends.
 */
export function GroupRow({
  first,
  last,
  onPress,
  accessibilityLabel,
  children,
}: {
  first?: boolean;
  last?: boolean;
  onPress?: () => void;
  accessibilityLabel?: string;
  children: React.ReactNode;
}) {
  return (
    <Pressable
      onPress={onPress}
      disabled={!onPress}
      accessibilityRole={onPress ? "button" : undefined}
      accessibilityLabel={accessibilityLabel}
      style={({ pressed }) => [
        s.row,
        first ? s.rowFirst : s.rowJoin,
        last && s.rowLast,
        pressed && { backgroundColor: c.mutedBg },
      ]}
    >
      {children}
    </Pressable>
  );
}

/** Status as coloured text (job, invoice, quote, vetting). */
export function StatusText({ value }: { value: string }) {
  const tone = badgeStyle[value] ?? { bg: c.mutedBg, fg: c.muted };
  return <Text style={[s.status, { color: tone.fg }]}>{labelFor(value)}</Text>;
}

/** Status colour, for dots and accents next to StatusText. */
export function statusColor(value: string): string {
  return (badgeStyle[value] ?? { fg: c.muted }).fg;
}

const s = StyleSheet.create({
  pill: {
    flexDirection: "row", alignItems: "center", gap: 6, minHeight: 44,
    paddingHorizontal: 14, borderRadius: 22, backgroundColor: c.primary,
  },
  pillText: { color: c.white, fontWeight: "700", fontSize: 15 },
  screenHead: {
    flexDirection: "row", alignItems: "center", justifyContent: "space-between", gap: 12,
    paddingHorizontal: 16, paddingTop: 8, paddingBottom: 12,
  },
  screenTitle: { flex: 1, fontSize: 30, fontWeight: "800", color: c.ink, letterSpacing: -0.4 },
  sectionLabel: { flexDirection: "row", alignItems: "baseline", justifyContent: "space-between", marginTop: 20, marginBottom: 8 },
  sectionLabelText: { fontSize: 17, fontWeight: "800", color: c.ink },
  sectionDetail: { fontSize: 13, fontWeight: "600", color: c.muted },
  row: {
    flexDirection: "row", alignItems: "center", gap: 12, minHeight: 64,
    paddingHorizontal: 14, paddingVertical: 12,
    backgroundColor: c.card, borderLeftWidth: 1, borderRightWidth: 1, borderColor: c.line,
  },
  rowFirst: { borderTopWidth: 1, borderTopLeftRadius: 16, borderTopRightRadius: 16 },
  rowJoin: { borderTopWidth: 1, borderTopColor: c.line },
  rowLast: { borderBottomWidth: 1, borderBottomLeftRadius: 16, borderBottomRightRadius: 16 },
  status: { fontSize: 12, fontWeight: "700" },
});

// Design-system kit (docs/design/medja-design-system.md).
export * from "./kit";
export * from "./feedback";

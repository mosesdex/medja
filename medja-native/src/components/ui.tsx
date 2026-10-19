import React from "react";
import {
  View,
  Text,
  Pressable,
  TextInput,
  ActivityIndicator,
  StyleSheet,
  TextInputProps,
  ViewStyle,
} from "react-native";
import { SymbolView } from "expo-symbols";
import { c, badgeStyle, labelFor } from "@/lib/theme";
import { formatNaira } from "@/lib/money";

export function Card({ children, style }: { children: React.ReactNode; style?: ViewStyle }) {
  return <View style={[s.card, style]}>{children}</View>;
}

export function Btn({
  title,
  onPress,
  kind = "primary",
  loading,
  disabled,
}: {
  title: string;
  onPress?: () => void;
  kind?: "primary" | "green" | "outline";
  loading?: boolean;
  disabled?: boolean;
}) {
  const bg = kind === "primary" ? c.primary : kind === "green" ? c.accent : c.card;
  const fg = kind === "outline" ? c.ink : c.white;
  return (
    <Pressable
      onPress={onPress}
      disabled={disabled || loading}
      style={({ pressed }) => [
        s.btn,
        { backgroundColor: bg, opacity: disabled ? 0.5 : pressed ? 0.85 : 1 },
        kind === "outline" && { borderWidth: 1.5, borderColor: c.line },
      ]}
    >
      {loading ? (
        <ActivityIndicator color={fg} />
      ) : (
        <Text style={[s.btnText, { color: fg }]}>{title}</Text>
      )}
    </Pressable>
  );
}

export function Field(props: TextInputProps & { label?: string }) {
  const { label, ...rest } = props;
  return (
    <View style={{ marginBottom: 12 }}>
      {label ? <Text style={s.label}>{label}</Text> : null}
      <TextInput placeholderTextColor={c.muted} style={s.input} {...rest} />
    </View>
  );
}

export function Badge({ value }: { value: string }) {
  const st = badgeStyle[value] ?? { bg: c.mutedBg, fg: c.muted };
  const label = labelFor(value);
  return (
    <View style={[s.badge, { backgroundColor: st.bg }]}>
      <Text style={[s.badgeText, { color: st.fg }]}>{label}</Text>
    </View>
  );
}

export function Money({ kobo }: { kobo: number | null | undefined }) {
  return <Text style={s.money}>{formatNaira(kobo ?? 0)}</Text>;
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
  const color = tone === "green" ? c.accent : tone === "amber" ? c.amber : c.ink;
  return (
    <View style={[s.card, { flex: 1, padding: 14 }]}>
      <Text style={{ fontSize: 12, color: c.muted, fontWeight: "600" }} numberOfLines={1}>{label}</Text>
      {/* Large naira amounts shrink to fit instead of wrapping onto a second line. */}
      <Text
        style={{ fontSize: 20, fontWeight: "800", marginTop: 4, color }}
        numberOfLines={1}
        adjustsFontSizeToFit
        minimumFontScale={0.5}
      >
        {value}
      </Text>
    </View>
  );
}

export function H1({ children }: { children: React.ReactNode }) {
  return <Text style={s.h1}>{children}</Text>;
}
export function Muted({ children }: { children: React.ReactNode }) {
  return <Text style={{ color: c.muted, fontSize: 13 }}>{children}</Text>;
}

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
  const label = labelFor(value);
  return <Text style={[s.status, { color: tone.fg }]}>{label}</Text>;
}

/** Status colour, for dots and accents next to StatusText. */
export function statusColor(value: string): string {
  return (badgeStyle[value] ?? { fg: c.muted }).fg;
}

const s = StyleSheet.create({
  card: { backgroundColor: c.card, borderRadius: 14, borderWidth: 1, borderColor: c.line, padding: 14 },
  btn: { minHeight: 50, borderRadius: 13, alignItems: "center", justifyContent: "center", paddingHorizontal: 18 },
  btnText: { fontSize: 15, fontWeight: "700" },
  label: { fontSize: 13, fontWeight: "600", color: c.ink, marginBottom: 4 },
  input: {
    borderWidth: 1, borderColor: c.line, borderRadius: 12, paddingHorizontal: 14,
    paddingVertical: 12, fontSize: 16, color: c.ink, backgroundColor: c.white,
  },
  badge: { alignSelf: "flex-start", borderRadius: 999, paddingHorizontal: 9, paddingVertical: 3 },
  badgeText: { fontSize: 11, fontWeight: "700" },
  money: { fontVariant: ["tabular-nums"], fontWeight: "700", color: c.ink },
  h1: { fontSize: 22, fontWeight: "800", color: c.ink },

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

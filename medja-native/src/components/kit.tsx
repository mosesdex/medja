import React, { useMemo, useState } from "react";
import {
  View,
  Text,
  TextInput,
  Pressable,
  ScrollView,
  RefreshControl,
  KeyboardAvoidingView,
  ActivityIndicator,
  Platform,
  StyleSheet,
  type TextInputProps,
  type ViewStyle,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { SymbolView, type SymbolViewProps } from "expo-symbols";
import { c } from "@/lib/theme";

type Icon = SymbolViewProps["name"];

/* ------------------------------------------------------------- buttons */

export function Button({
  title,
  onPress,
  variant = "primary",
  loading,
  disabled,
  icon,
  accessibilityHint,
}: {
  title: string;
  onPress?: () => void;
  variant?: "primary" | "secondary" | "outline" | "destructive";
  loading?: boolean;
  disabled?: boolean;
  icon?: Icon;
  accessibilityHint?: string;
}) {
  const v = VARIANTS[variant];
  const inactive = disabled || loading;
  return (
    <Pressable
      onPress={onPress}
      disabled={inactive}
      accessibilityRole="button"
      accessibilityLabel={title}
      accessibilityHint={accessibilityHint}
      accessibilityState={{ disabled: !!inactive, busy: !!loading }}
      style={({ pressed }) => [
        k.btn,
        { backgroundColor: pressed ? v.pressed : v.bg, borderColor: v.border },
        disabled && !loading && k.btnDisabled,
      ]}
    >
      {loading ? (
        <ActivityIndicator color={v.fg} />
      ) : (
        <>
          {icon ? <SymbolView name={icon} tintColor={v.fg} size={17} weight="semibold" /> : null}
          <Text style={[k.btnText, { color: v.fg }]}>{title}</Text>
        </>
      )}
    </Pressable>
  );
}

const VARIANTS = {
  primary: { bg: c.primary, pressed: c.primaryDark, fg: c.white, border: c.primary },
  secondary: { bg: c.primarySoft, pressed: "#DBEAFE", fg: c.primary, border: c.primarySoft },
  outline: { bg: c.card, pressed: c.mutedBg, fg: c.ink, border: c.line },
  destructive: { bg: c.card, pressed: "#FEF2F2", fg: c.danger, border: c.line },
} as const;

/* -------------------------------------------------------------- fields */

export function TextField({
  label,
  hint,
  error,
  style,
  ...rest
}: TextInputProps & { label: string; hint?: string; error?: string | null }) {
  const [focused, setFocused] = useState(false);
  return (
    <View style={k.field}>
      <Text style={k.label}>{label}</Text>
      <TextInput
        accessibilityLabel={label}
        accessibilityHint={hint}
        placeholderTextColor={c.muted}
        {...rest}
        onFocus={(e) => { setFocused(true); rest.onFocus?.(e); }}
        onBlur={(e) => { setFocused(false); rest.onBlur?.(e); }}
        style={[
          k.input,
          rest.multiline && { minHeight: 96, textAlignVertical: "top", paddingTop: 12 },
          focused && { borderColor: c.primary },
          !!error && { borderColor: c.danger },
          style,
        ]}
      />
      {error ? <Text style={k.error} accessibilityLiveRegion="polite">{error}</Text> : hint ? <Text style={k.hint}>{hint}</Text> : null}
    </View>
  );
}

/** A small, fixed set of options (job type, client kind). */
export function ChoiceChips<T extends string>({
  label,
  options,
  value,
  onChange,
}: {
  label: string;
  options: { value: T; label: string }[];
  value: T | null;
  onChange: (v: T) => void;
}) {
  return (
    <View style={k.field} accessibilityRole="radiogroup" accessibilityLabel={label}>
      <Text style={k.label}>{label}</Text>
      <View style={k.chips}>
        {options.map((o) => {
          const on = o.value === value;
          return (
            <Pressable
              key={o.value}
              onPress={() => onChange(o.value)}
              accessibilityRole="radio"
              accessibilityState={{ checked: on }}
              accessibilityLabel={o.label}
              style={({ pressed }) => [k.chip, on && k.chipOn, pressed && !on && { backgroundColor: c.mutedBg }]}
            >
              {on ? <SymbolView name={{ ios: "checkmark", android: "check", web: "check" }} tintColor={c.white} size={13} weight="bold" /> : null}
              <Text style={[k.chipText, on && { color: c.white }]}>{o.label}</Text>
            </Pressable>
          );
        })}
      </View>
    </View>
  );
}

/**
 * Pick one item from a long list (clients, staff, templates): search box
 * plus a short, filtered list with the selection checked.
 */
export function SearchSelect({
  label,
  items,
  value,
  onChange,
  emptyText,
  placeholder = "Search",
  visible = 6,
}: {
  label: string;
  items: { id: string; label: string; detail?: string }[];
  value: string | null;
  onChange: (id: string) => void;
  emptyText: string;
  placeholder?: string;
  visible?: number;
}) {
  const [q, setQ] = useState("");
  const selected = items.find((i) => i.id === value) ?? null;
  const matches = useMemo(() => {
    const needle = q.trim().toLowerCase();
    const list = needle ? items.filter((i) => `${i.label} ${i.detail ?? ""}`.toLowerCase().includes(needle)) : items;
    return list.slice(0, visible);
  }, [items, q, visible]);

  return (
    <View style={k.field}>
      <Text style={k.label}>{label}</Text>
      {items.length > visible ? (
        <View style={k.search}>
          <SymbolView name={{ ios: "magnifyingglass", android: "search", web: "search" }} tintColor={c.muted} size={16} />
          <TextInput
            value={q}
            onChangeText={setQ}
            placeholder={selected && !q ? `${placeholder} · ${selected.label} selected` : placeholder}
            placeholderTextColor={c.muted}
            accessibilityLabel={`Search ${label.toLowerCase()}`}
            autoCorrect={false}
            style={k.searchInput}
          />
        </View>
      ) : null}
      {items.length === 0 ? (
        <Text style={k.hint}>{emptyText}</Text>
      ) : matches.length === 0 ? (
        <Text style={k.hint}>No match for “{q}”.</Text>
      ) : (
        <View>
          {matches.map((i, idx) => {
            const on = i.id === value;
            return (
              <Pressable
                key={i.id}
                onPress={() => onChange(i.id)}
                accessibilityRole="radio"
                accessibilityState={{ checked: on }}
                accessibilityLabel={i.detail ? `${i.label}, ${i.detail}` : i.label}
                style={({ pressed }) => [
                  k.option,
                  idx === 0 ? k.optFirst : k.optJoin,
                  idx === matches.length - 1 && k.optLast,
                  on && { backgroundColor: c.primarySoft },
                  pressed && !on && { backgroundColor: c.mutedBg },
                ]}
              >
                <View style={{ flex: 1, minWidth: 0 }}>
                  <Text style={[k.optText, on && { color: c.primary }]} numberOfLines={1}>{i.label}</Text>
                  {i.detail ? <Text style={k.optDetail} numberOfLines={1}>{i.detail}</Text> : null}
                </View>
                {on ? <SymbolView name={{ ios: "checkmark", android: "check", web: "check" }} tintColor={c.primary} size={16} weight="bold" /> : null}
              </Pressable>
            );
          })}
        </View>
      )}
    </View>
  );
}

export function Checkbox({ label, checked, onChange, strike }: { label: string; checked: boolean; onChange: (v: boolean) => void; strike?: boolean }) {
  return (
    <Pressable
      onPress={() => onChange(!checked)}
      accessibilityRole="checkbox"
      accessibilityState={{ checked }}
      accessibilityLabel={label}
      hitSlop={4}
      style={({ pressed }) => [k.check, pressed && { opacity: 0.7 }]}
    >
      <View style={[k.box, checked && k.boxOn]}>
        {checked ? <SymbolView name={{ ios: "checkmark", android: "check", web: "check" }} tintColor={c.white} size={14} weight="bold" /> : null}
      </View>
      <Text style={[k.checkText, checked && strike && k.checkDone]}>{label}</Text>
    </Pressable>
  );
}

/* -------------------------------------------------------------- layout */

/**
 * Body for stack (non-tab) screens: scroll, pull-to-refresh, keyboard-safe,
 * with an optional pinned footer for the screen's main button.
 */
export function Screen({
  children,
  footer,
  refreshing,
  onRefresh,
  edges = ["bottom"],
}: {
  children: React.ReactNode;
  footer?: React.ReactNode;
  refreshing?: boolean;
  onRefresh?: () => void;
  edges?: ("top" | "bottom")[];
}) {
  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: c.bg }} edges={edges}>
      <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === "ios" ? "padding" : undefined} keyboardVerticalOffset={Platform.OS === "ios" ? 100 : 0}>
        <ScrollView
          contentContainerStyle={k.screen}
          keyboardShouldPersistTaps="handled"
          keyboardDismissMode="interactive"
          refreshControl={onRefresh ? <RefreshControl refreshing={!!refreshing} onRefresh={onRefresh} tintColor={c.primary} /> : undefined}
        >
          {children}
        </ScrollView>
        {footer ? <View style={k.footer}>{footer}</View> : null}
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

/** A titled block of fields or content on a white surface. */
export function FormSection({ title, children, style }: { title?: string; children: React.ReactNode; style?: ViewStyle }) {
  return (
    <View style={style}>
      {title ? <Text style={k.sectionTitle} accessibilityRole="header">{title}</Text> : null}
      <View style={k.section}>{children}</View>
    </View>
  );
}

/** Label / value row; stack them inside a FormSection or on their own (pass first/last). */
export function DetailRow({ label, value, bold, last }: { label: string; value: React.ReactNode; bold?: boolean; last?: boolean }) {
  return (
    <View style={[k.detail, !last && k.detailRule]}>
      <Text style={[k.detailLabel, bold && { color: c.ink, fontWeight: "800" }]}>{label}</Text>
      {typeof value === "string" ? (
        <Text style={[k.detailValue, bold && { fontWeight: "800", fontSize: 17 }]} selectable>{value}</Text>
      ) : (
        <View style={{ flexShrink: 1, alignItems: "flex-end" }}>{value}</View>
      )}
    </View>
  );
}

export function EmptyState({ icon, title, text, action }: { icon: Icon; title: string; text: string; action?: { label: string; onPress: () => void } }) {
  return (
    <View style={k.empty}>
      <SymbolView name={icon} tintColor={c.primary} size={28} />
      <Text style={k.emptyTitle}>{title}</Text>
      <Text style={k.emptyText}>{text}</Text>
      {action ? (
        <Pressable
          onPress={action.onPress}
          accessibilityRole="button"
          accessibilityLabel={action.label}
          style={({ pressed }) => [k.emptyBtn, pressed && { opacity: 0.7 }]}
        >
          <Text style={k.emptyBtnText}>{action.label}</Text>
        </Pressable>
      ) : null}
    </View>
  );
}

export function ErrorState({ message, onRetry }: { message: string; onRetry: () => void }) {
  return (
    <View style={k.empty} accessibilityRole="alert">
      <SymbolView name={{ ios: "wifi.exclamationmark", android: "cloud_off", web: "cloud_off" }} tintColor={c.danger} size={28} />
      <Text style={k.emptyTitle}>Couldn't load this</Text>
      <Text style={k.emptyText}>{message}</Text>
      <Pressable onPress={onRetry} accessibilityRole="button" accessibilityLabel="Try again" style={({ pressed }) => [k.emptyBtn, pressed && { opacity: 0.7 }]}>
        <Text style={k.emptyBtnText}>Try again</Text>
      </Pressable>
    </View>
  );
}

/** Placeholder rows shown while a list loads (no blank screens, no false "empty"). */
export function LoadingRows({ rows = 4, panel }: { rows?: number; panel?: boolean }) {
  return (
    <View accessibilityLabel="Loading" accessibilityRole="progressbar">
      {panel ? <View style={[k.skel, { height: 150, borderRadius: 16, marginBottom: 28 }]} /> : null}
      <View style={[k.skel, { width: 120, height: 18, borderRadius: 6, marginTop: 4, marginBottom: 12 }]} />
      {Array.from({ length: rows }).map((_, i) => (
        <View key={i} style={[k.skelRow, i === 0 && k.optFirst, i > 0 && k.optJoin, i === rows - 1 && k.optLast]}>
          <View style={{ flex: 1, gap: 8 }}>
            <View style={[k.skel, { width: "60%", height: 14 }]} />
            <View style={[k.skel, { width: "40%", height: 12 }]} />
          </View>
          <View style={[k.skel, { width: 64, height: 14 }]} />
        </View>
      ))}
    </View>
  );
}

/** Loading → error → content, in that order. */
export function DataState<T>({
  state,
  children,
  rows,
  panel,
}: {
  state: { data: T | null; error: string | null; reload: () => void };
  children: (data: T) => React.ReactNode;
  rows?: number;
  panel?: boolean;
}) {
  if (state.error && state.data === null) return <ErrorState message={state.error} onRetry={state.reload} />;
  if (state.data === null) return <LoadingRows rows={rows} panel={panel} />;
  return <>{children(state.data)}</>;
}

/** Text action in a navigation header ("Add", "Save"), 44pt target. */
export function HeaderButton({ label, onPress, icon, disabled }: { label: string; onPress: () => void; icon?: Icon; disabled?: boolean }) {
  return (
    <Pressable
      onPress={onPress}
      disabled={disabled}
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{ disabled: !!disabled }}
      hitSlop={10}
      style={({ pressed }) => ({ flexDirection: "row", alignItems: "center", gap: 4, minHeight: 44, opacity: disabled ? 0.4 : pressed ? 0.5 : 1 })}
    >
      {icon ? <SymbolView name={icon} tintColor={c.primary} size={18} weight="semibold" /> : null}
      <Text style={{ color: c.primary, fontSize: 17, fontWeight: icon ? "600" : "700" }}>{label}</Text>
    </Pressable>
  );
}

/** Two-letter initials avatar for people. */
export function Avatar({ name, tone = "primary" }: { name: string; tone?: "primary" | "muted" }) {
  const letters = name.split(/\s+/).filter(Boolean).slice(0, 2).map((w) => w[0]).join("").toUpperCase();
  return (
    <View style={{ width: 40, height: 40, borderRadius: 20, alignItems: "center", justifyContent: "center", backgroundColor: tone === "primary" ? c.primarySoft : c.mutedBg }}>
      <Text style={{ color: tone === "primary" ? c.primary : c.muted, fontWeight: "800", fontSize: 15 }}>{letters || "?"}</Text>
    </View>
  );
}

/* ---------------------------------------------------------- money panel */

export function MoneyPanel({
  outstanding,
  hint,
  onOpen,
  left,
  right,
}: {
  outstanding: string;
  hint: string;
  onOpen: () => void;
  left: { label: string; value: string; positive?: boolean };
  right: { label: string; value: string; onPress?: () => void };
}) {
  const chevron = <SymbolView name={{ ios: "chevron.right", android: "chevron_right", web: "chevron_right" }} tintColor={c.muted} size={14} weight="semibold" />;
  return (
    <View style={k.panel}>
      <Pressable
        onPress={onOpen}
        accessibilityRole="button"
        accessibilityLabel={`Outstanding ${outstanding}, ${hint}. Open receivables`}
        style={({ pressed }) => [k.owed, pressed && { backgroundColor: c.mutedBg }]}
      >
        <View style={{ flex: 1 }}>
          <Text style={k.panelLabel}>Outstanding</Text>
          <Text style={k.owedValue} numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.6}>{outstanding}</Text>
          <Text style={k.panelHint}>{hint}</Text>
        </View>
        {chevron}
      </Pressable>
      <View style={k.split}>
        <View style={k.splitCell}>
          <Text style={k.panelLabel}>{left.label}</Text>
          <Text style={[k.splitValue, left.positive && { color: c.accent }]} numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.6}>{left.value}</Text>
        </View>
        <View style={k.splitRule} />
        {right.onPress ? (
          <Pressable
            onPress={right.onPress}
            accessibilityRole="button"
            accessibilityLabel={`${right.label}, ${right.value}`}
            style={({ pressed }) => [k.splitCell, k.splitLink, pressed && { backgroundColor: c.mutedBg }]}
          >
            <View style={{ flex: 1 }}>
              <Text style={k.panelLabel}>{right.label}</Text>
              <Text style={k.splitValue} numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.6}>{right.value}</Text>
            </View>
            {chevron}
          </Pressable>
        ) : (
          <View style={k.splitCell}>
            <Text style={k.panelLabel}>{right.label}</Text>
            <Text style={k.splitValue} numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.6}>{right.value}</Text>
          </View>
        )}
      </View>
    </View>
  );
}

const k = StyleSheet.create({
  btn: {
    minHeight: 50, borderRadius: 14, borderWidth: 1, flexDirection: "row", gap: 8,
    alignItems: "center", justifyContent: "center", paddingHorizontal: 18,
  },
  btnDisabled: { opacity: 0.45 },
  btnText: { fontSize: 16, fontWeight: "700" },

  field: { marginBottom: 16 },
  label: { fontSize: 13, fontWeight: "600", color: c.ink, marginBottom: 6 },
  input: {
    minHeight: 48, borderWidth: 1, borderColor: c.line, borderRadius: 12, paddingHorizontal: 14,
    fontSize: 16, color: c.ink, backgroundColor: c.white,
  },
  hint: { fontSize: 13, color: c.muted, marginTop: 6 },
  error: { fontSize: 13, color: c.danger, fontWeight: "600", marginTop: 6 },

  chips: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
  chip: {
    minHeight: 44, flexDirection: "row", alignItems: "center", gap: 6, paddingHorizontal: 16,
    borderRadius: 999, borderWidth: 1, borderColor: c.line, backgroundColor: c.card,
  },
  chipOn: { backgroundColor: c.primary, borderColor: c.primary },
  chipText: { fontSize: 15, fontWeight: "600", color: c.ink },

  search: {
    flexDirection: "row", alignItems: "center", gap: 8, minHeight: 44, paddingHorizontal: 12,
    borderRadius: 12, backgroundColor: c.mutedBg, marginBottom: 8,
  },
  searchInput: { flex: 1, fontSize: 16, color: c.ink, paddingVertical: 10 },
  option: {
    minHeight: 50, flexDirection: "row", alignItems: "center", gap: 10, paddingHorizontal: 14, paddingVertical: 10,
    backgroundColor: c.card, borderLeftWidth: 1, borderRightWidth: 1, borderColor: c.line,
  },
  optFirst: { borderTopWidth: 1, borderTopLeftRadius: 12, borderTopRightRadius: 12 },
  optJoin: { borderTopWidth: 1, borderTopColor: c.line },
  optLast: { borderBottomWidth: 1, borderBottomLeftRadius: 12, borderBottomRightRadius: 12 },
  optText: { fontSize: 16, fontWeight: "600", color: c.ink },
  optDetail: { fontSize: 13, color: c.muted, marginTop: 1 },

  check: { flexDirection: "row", alignItems: "center", gap: 12, minHeight: 44, paddingVertical: 6 },
  box: { width: 24, height: 24, borderRadius: 7, borderWidth: 1.5, borderColor: "#94A3B8", alignItems: "center", justifyContent: "center", backgroundColor: c.white },
  boxOn: { backgroundColor: c.accent, borderColor: c.accent },
  checkText: { flex: 1, fontSize: 16, color: c.ink },
  checkDone: { color: c.muted, textDecorationLine: "line-through" },

  screen: { padding: 16, paddingBottom: 40 },
  footer: { paddingHorizontal: 16, paddingTop: 10, paddingBottom: 10, borderTopWidth: 1, borderTopColor: c.line, backgroundColor: c.bg, gap: 8 },
  sectionTitle: { fontSize: 17, fontWeight: "800", color: c.ink, marginBottom: 8, marginTop: 4 },
  section: { backgroundColor: c.card, borderRadius: 16, borderWidth: 1, borderColor: c.line, padding: 16, marginBottom: 20 },

  detail: { flexDirection: "row", justifyContent: "space-between", alignItems: "flex-start", gap: 16, paddingVertical: 12 },
  detailRule: { borderBottomWidth: 1, borderBottomColor: c.line },
  detailLabel: { fontSize: 15, color: c.muted },
  detailValue: { flexShrink: 1, fontSize: 15, fontWeight: "600", color: c.ink, textAlign: "right", fontVariant: ["tabular-nums"] },

  empty: {
    alignItems: "center", backgroundColor: c.card, borderRadius: 16, borderWidth: 1, borderColor: c.line,
    paddingVertical: 28, paddingHorizontal: 24, gap: 6,
  },
  emptyTitle: { fontSize: 16, fontWeight: "700", color: c.ink, marginTop: 4, textAlign: "center" },
  emptyText: { fontSize: 14, color: c.muted, textAlign: "center", lineHeight: 20 },
  emptyBtn: { marginTop: 8, minHeight: 44, paddingHorizontal: 18, borderRadius: 22, backgroundColor: c.primarySoft, justifyContent: "center" },
  emptyBtnText: { color: c.primary, fontWeight: "700", fontSize: 15 },

  skel: { backgroundColor: c.mutedBg, borderRadius: 6 },
  skelRow: {
    flexDirection: "row", alignItems: "center", gap: 12, minHeight: 64, paddingHorizontal: 14,
    backgroundColor: c.card, borderLeftWidth: 1, borderRightWidth: 1, borderColor: c.line,
  },

  panel: { backgroundColor: c.card, borderRadius: 16, borderWidth: 1, borderColor: c.line, overflow: "hidden", marginBottom: 8 },
  owed: { flexDirection: "row", alignItems: "center", gap: 12, padding: 16 },
  panelLabel: { fontSize: 13, fontWeight: "600", color: c.muted },
  owedValue: { fontSize: 34, fontWeight: "800", color: c.amber, fontVariant: ["tabular-nums"], letterSpacing: -0.5, marginTop: 2 },
  panelHint: { fontSize: 13, color: c.muted, marginTop: 2 },
  split: { flexDirection: "row", borderTopWidth: 1, borderTopColor: c.line },
  splitCell: { flex: 1, paddingHorizontal: 16, paddingVertical: 12 },
  splitLink: { flexDirection: "row", alignItems: "center", gap: 8 },
  splitRule: { width: 1, backgroundColor: c.line },
  splitValue: { fontSize: 19, fontWeight: "700", color: c.ink, fontVariant: ["tabular-nums"], marginTop: 2 },
});

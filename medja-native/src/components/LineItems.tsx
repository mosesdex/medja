import { View, Text, TextInput, Pressable, StyleSheet } from "react-native";
import { SymbolView } from "expo-symbols";
import { c } from "@/lib/theme";
import { formatNaira, toKobo } from "@/lib/money";

export interface DraftLine { label: string; amount: string }

/** Lines with a description and a naira amount; both required to count. */
export function cleanLines(lines: DraftLine[]) {
  return lines
    .map((l) => ({ label: l.label.trim(), amount_kobo: toKobo(Number(l.amount.replace(/[^\d.]/g, "")) || 0) }))
    .filter((l) => l.label && l.amount_kobo > 0);
}

/**
 * Editable invoice / quote lines: labelled description + amount, remove,
 * add line, and optional one-tap templates.
 */
export function LineItemsEditor({
  lines,
  onChange,
  templates,
}: {
  lines: DraftLine[];
  onChange: (l: DraftLine[]) => void;
  templates?: { id: string; label: string; floor_kobo: number }[];
}) {
  const update = (i: number, patch: Partial<DraftLine>) => onChange(lines.map((l, j) => (j === i ? { ...l, ...patch } : l)));
  const remove = (i: number) => onChange(lines.length === 1 ? [{ label: "", amount: "" }] : lines.filter((_, j) => j !== i));
  const add = () => onChange([...lines, { label: "", amount: "" }]);
  const addTemplate = (t: { label: string; floor_kobo: number }) => {
    const filled = lines.filter((l) => l.label || l.amount);
    onChange([...filled, { label: t.label, amount: t.floor_kobo ? String(t.floor_kobo / 100) : "" }]);
  };

  return (
    <View>
      {templates && templates.length > 0 ? (
        <View style={{ marginBottom: 16 }}>
          <Text style={st.label}>Quick add</Text>
          <View style={st.chips}>
            {templates.map((t) => (
              <Pressable
                key={t.id}
                onPress={() => addTemplate(t)}
                accessibilityRole="button"
                accessibilityLabel={`Add ${t.label}, from ${formatNaira(t.floor_kobo)}`}
                style={({ pressed }) => [st.chip, pressed && { backgroundColor: c.primarySoft }]}
              >
                <SymbolView name={{ ios: "plus", android: "add", web: "add" }} tintColor={c.primary} size={12} weight="bold" />
                <Text style={st.chipText} numberOfLines={1}>{t.label}</Text>
              </Pressable>
            ))}
          </View>
        </View>
      ) : null}

      {lines.map((l, i) => (
        <View key={i} style={[st.line, i > 0 && st.lineRule]}>
          <View style={{ flex: 1, gap: 8 }}>
            <TextInput
              value={l.label}
              onChangeText={(t) => update(i, { label: t })}
              placeholder="What was done, e.g. Deep clean, 3-bed flat"
              placeholderTextColor={c.muted}
              accessibilityLabel={`Line ${i + 1} description`}
              style={st.input}
            />
            <View style={st.amountRow}>
              <Text style={st.naira}>₦</Text>
              <TextInput
                value={l.amount}
                onChangeText={(t) => update(i, { amount: t })}
                placeholder="Amount"
                placeholderTextColor={c.muted}
                keyboardType="number-pad"
                accessibilityLabel={`Line ${i + 1} amount in naira`}
                style={[st.input, { flex: 1 }]}
              />
            </View>
          </View>
          <Pressable
            onPress={() => remove(i)}
            accessibilityRole="button"
            accessibilityLabel={`Remove line ${i + 1}`}
            hitSlop={8}
            style={({ pressed }) => [st.remove, pressed && { opacity: 0.5 }]}
          >
            <SymbolView name={{ ios: "minus.circle.fill", android: "remove_circle", web: "remove_circle" }} tintColor={c.danger} size={22} />
          </Pressable>
        </View>
      ))}

      <Pressable onPress={add} accessibilityRole="button" accessibilityLabel="Add another line" style={({ pressed }) => [st.addLine, pressed && { opacity: 0.6 }]}>
        <SymbolView name={{ ios: "plus.circle.fill", android: "add_circle", web: "add_circle" }} tintColor={c.primary} size={20} />
        <Text style={st.addText}>Add another line</Text>
      </Pressable>
    </View>
  );
}

/** Running totals shown above the save button. */
export function TotalsBox({ rows }: { rows: { label: string; value: number; strong?: boolean; negative?: boolean }[] }) {
  return (
    <View style={st.totals}>
      {rows.map((r) => (
        <View key={r.label} style={st.totalRow}>
          <Text style={[st.totalLabel, r.strong && st.totalStrong]}>{r.label}</Text>
          <Text style={[st.totalValue, r.strong && st.totalStrong, r.negative && { color: c.accent }]}>
            {r.negative ? "−" : ""}{formatNaira(r.value)}
          </Text>
        </View>
      ))}
    </View>
  );
}

const st = StyleSheet.create({
  label: { fontSize: 13, fontWeight: "600", color: c.ink, marginBottom: 6 },
  chips: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
  chip: {
    minHeight: 40, maxWidth: "100%", flexDirection: "row", alignItems: "center", gap: 6, paddingHorizontal: 12,
    borderRadius: 999, borderWidth: 1, borderColor: c.line, backgroundColor: c.card,
  },
  chipText: { fontSize: 14, fontWeight: "600", color: c.primary, flexShrink: 1 },
  line: { flexDirection: "row", alignItems: "center", gap: 10, paddingVertical: 12 },
  lineRule: { borderTopWidth: 1, borderTopColor: c.line },
  input: {
    minHeight: 46, borderWidth: 1, borderColor: c.line, borderRadius: 12, paddingHorizontal: 12,
    fontSize: 16, color: c.ink, backgroundColor: c.white,
  },
  amountRow: { flexDirection: "row", alignItems: "center", gap: 8 },
  naira: { fontSize: 16, fontWeight: "700", color: c.muted },
  remove: { width: 44, height: 44, alignItems: "center", justifyContent: "center" },
  addLine: { flexDirection: "row", alignItems: "center", gap: 8, minHeight: 44, marginTop: 4 },
  addText: { fontSize: 16, fontWeight: "700", color: c.primary },
  totals: { gap: 6, marginBottom: 4 },
  totalRow: { flexDirection: "row", justifyContent: "space-between" },
  totalLabel: { fontSize: 15, color: c.muted },
  totalValue: { fontSize: 15, fontWeight: "600", color: c.ink, fontVariant: ["tabular-nums"] },
  totalStrong: { fontSize: 17, fontWeight: "800", color: c.ink },
});

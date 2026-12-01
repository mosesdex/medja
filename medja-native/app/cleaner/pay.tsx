import { Text, ScrollView, RefreshControl, StyleSheet } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { supabase } from "@/lib/supabase";
import { useAuth } from "@/lib/auth";
import { useLoad, must } from "@/lib/useLoad";
import { c, labelFor } from "@/lib/theme";
import { formatNaira } from "@/lib/money";
import { DataState, DetailRow, FormSection, ScreenHeader } from "@/components/ui";

const FINISHED = ["done", "invoiced", "paid"];

export default function CleanerPay() {
  const { member } = useAuth();
  const state = useLoad(async () => {
    const s = must(
      await supabase.from("staff_profiles").select("id, pay_kobo, pay_basis").eq("user_id", member?.userId ?? "").maybeSingle(),
      "your pay details",
    ) as { id: string; pay_kobo: number | null; pay_basis: string | null } | null;
    if (!s) return { staff: null, monthDone: 0, allDone: 0, assigned: 0 };
    // my_jobs: one row per job assigned to this cleaner (cleaners can't read jobs).
    const a = (must(
      await supabase.from("my_jobs").select("status, scheduled_at"),
      "your jobs",
    ) ?? []) as { status: string; scheduled_at: string }[];
    const monthStart = new Date();
    monthStart.setDate(1);
    monthStart.setHours(0, 0, 0, 0);
    const done = a.filter((x) => FINISHED.includes(x.status));
    return {
      staff: s,
      monthDone: done.filter((x) => new Date(x.scheduled_at) >= monthStart).length,
      allDone: done.length,
      assigned: a.length,
    };
  });

  const month = new Date().toLocaleDateString("en-NG", { month: "long" });

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: c.bg }} edges={["top"]}>
      <ScreenHeader title="My pay" />
      <ScrollView
        contentContainerStyle={st.wrap}
        refreshControl={<RefreshControl refreshing={state.refreshing} onRefresh={state.refresh} tintColor={c.primary} />}
      >
        <DataState state={state} rows={3}>
          {({ staff, monthDone, allDone, assigned }) => {
            if (!staff) {
              return <Text style={st.help}>Your staff profile isn't linked to this login yet. Ask your supervisor to add you.</Text>;
            }
            const rate = staff.pay_kobo ?? 0;
            const perJob = (staff.pay_basis ?? "per_job") === "per_job";
            return (
              <>
                {perJob ? (
                  <>
                    <Text style={st.label}>Earned in {month} so far</Text>
                    <Text style={st.hero} numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.6}>{formatNaira(rate * monthDone)}</Text>
                    <Text style={st.sub}>{monthDone} finished job{monthDone === 1 ? "" : "s"} × {formatNaira(rate)}</Text>
                  </>
                ) : (
                  <>
                    <Text style={st.label}>Your rate</Text>
                    <Text style={st.hero}>{formatNaira(rate)}</Text>
                    <Text style={st.sub}>{labelFor(staff.pay_basis ?? "")}</Text>
                  </>
                )}

                <FormSection title="Summary">
                  <DetailRow label="Pay rate" value={rate ? `${formatNaira(rate)} ${labelFor(staff.pay_basis ?? "per_job").toLowerCase()}` : "Not set"} />
                  <DetailRow label={`Jobs finished in ${month}`} value={String(monthDone)} />
                  <DetailRow label="Jobs finished, all time" value={String(allDone)} />
                  <DetailRow label="Jobs assigned, all time" value={String(assigned)} last />
                </FormSection>

                <Text style={st.help}>
                  This is an estimate from your finished jobs. Your company confirms the final amount when it runs payroll.
                </Text>
              </>
            );
          }}
        </DataState>
      </ScrollView>
    </SafeAreaView>
  );
}

const st = StyleSheet.create({
  wrap: { paddingHorizontal: 16, paddingBottom: 40 },
  label: { fontSize: 15, fontWeight: "700", color: c.muted },
  hero: { fontSize: 40, fontWeight: "800", color: c.accent, letterSpacing: -0.8, fontVariant: ["tabular-nums"] },
  sub: { fontSize: 14, color: c.muted, marginBottom: 20, fontVariant: ["tabular-nums"] },
  help: { fontSize: 14, color: c.muted, lineHeight: 20 },
});


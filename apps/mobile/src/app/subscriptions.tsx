import { useRef, useState } from "react";
import { SkeletonList } from "@/components/ui/Skeleton";
import { View, Text, Pressable, Alert } from "react-native";
import { Stack } from "expo-router";
import { AddBillSheet } from "@/components/AddBillSheet";
import { FormSheet, SheetAmountInput, SheetField, SheetInput } from "@/components/ui/FormSheet";
import { SheetDateRow, toDateString } from "@/components/ui/SheetDateRow";
import { useUpdateBill } from "@/lib/queries/subscriptions";
import { todayISO } from "@/lib/today";
import { formatCents } from "@tally/core/money";
import { billsMonthlyTotal, byNextDue, isActiveExpenseStream, nextDueDate } from "@tally/core/subscriptionMath";
import { HeaderTextAction } from "@/components/ui/HeaderTextAction";
import { Card } from "@/components/ui/Card";
import { MoneyText } from "@/components/ui/MoneyText";
import { useSubscriptions, useDeleteSubscription, useSetAmortizeMonthly, useDismissedSubscriptions, useRestoreSubscription, type RecurringStream } from "@/lib/queries/subscriptions";
import { useThemeColors } from "@/theme/useThemeColors";
import { tight, useRF } from "@/theme/responsiveFont";
import { hairline } from "@/theme/colors";
import { NotLoaded } from "@/components/ui/NotLoaded";
import { TitledScroll } from "@/components/ui/LargeTitle";
import { useScreenContentTop } from "@/components/ui/ScreenHeader";
import { Check, SplitSquareVertical, ChevronDown, ChevronRight } from "lucide-react-native";

const TERM_OPTIONS = [3, 6, 9, 12];

// Same "chip, not plain text" treatment as web's AmortizeToggle.tsx --
// offered for anything charged less often than monthly (a prepaid 3/6/9/12-
// month plan). Once on, a row of term pills picks how many months the charge
// covers; it's split evenly across those months.
function AmortizeChip({ stream }: { stream: RecurringStream }) {
  const rf = useRF();
  const colors = useThemeColors();
  const setAmortize = useSetAmortizeMonthly();
  const term = stream.amortizeMonths ?? 12;

  return (
    <View className="gap-1.5 mt-1">
      <Pressable
        onPress={() => setAmortize.mutate({ id: stream.id, amortizeMonthly: !stream.amortizeMonthly })}
        disabled={setAmortize.isPending}
        className="flex-row items-center gap-1 self-start px-3 rounded-full disabled:opacity-40"
        style={{
          height: 34,
          backgroundColor: stream.amortizeMonthly ? colors["positive-subtle"] : colors["brand-subtle"],
          borderWidth: stream.amortizeMonthly ? 0 : 1,
          borderStyle: "dashed",
          borderColor: colors["brand-border"],
        }}
      >
        {stream.amortizeMonthly ? (
          <Check size={13} color={colors.positive} strokeWidth={2} />
        ) : (
          <SplitSquareVertical size={13} color={colors.brand} strokeWidth={2} />
        )}
        <Text className="font-ui-medium" style={{ fontSize: rf(13), color: stream.amortizeMonthly ? colors.positive : colors.brand }}>
          {setAmortize.isPending ? "…" : stream.amortizeMonthly ? `Spread across ${term} months` : "Spread across months?"}
        </Text>
      </Pressable>
      {stream.amortizeMonthly && (
        <View className="flex-row gap-1.5">
          {TERM_OPTIONS.map((m) => {
            const selected = m === term;
            return (
              <Pressable
                key={m}
                onPress={() => !selected && setAmortize.mutate({ id: stream.id, amortizeMonths: m })}
                disabled={setAmortize.isPending}
                hitSlop={5}
                className="px-3 rounded-full items-center justify-center disabled:opacity-40"
                style={{ height: 34, backgroundColor: selected ? colors.positive : colors["positive-subtle"] }}
              >
                <Text className="font-ui-medium" style={{ fontSize: rf(13), color: selected ? colors["on-brand"] : colors.positive }}>
                  {m} mo
                </Text>
              </Pressable>
            );
          })}
        </View>
      )}
    </View>
  );
}

const FREQUENCY_LABEL: Record<RecurringStream["frequency"], string> = {
  weekly: "Weekly",
  biweekly: "Biweekly",
  monthly: "Monthly",
  quarterly: "Quarterly",
  annual: "Annual",
};

function dueLabel(s: RecurringStream, today: string): { text: string; late: boolean } {
  const date = nextDueDate(s);
  if (!date) return { text: "No date yet", late: false };
  const day = new Date(`${date}T00:00:00Z`).toLocaleDateString("en-US", { month: "short", day: "numeric", timeZone: "UTC" });
  if (date === today) return { text: "Due today", late: false };
  return date < today ? { text: `Was due ${day}`, late: true } : { text: day, late: false };
}

const nameOf = (s: RecurringStream) => s.description ?? s.merchantKey;

/** One bill or paycheque: name, when it's next and how often, amount. Opens its sheet. */
function StreamRow({ s, first, today, onPress }: { s: RecurringStream; first: boolean; today: string; onPress: () => void }) {
  const colors = useThemeColors();
  const rf = useRF();
  const due = dueLabel(s, today);
  const often = s.amortizeMonthly ? `Every ${s.amortizeMonths ?? 12} months` : FREQUENCY_LABEL[s.frequency];
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={`${nameOf(s)}, ${formatCents(Math.abs(s.averageAmount))}, ${due.text}, ${often}${s.status === "at_risk" ? ", at risk" : ""}`}
      className="flex-row items-center gap-3 py-3.5 active:opacity-70"
      style={first ? undefined : { borderTopWidth: 1, borderTopColor: hairline(colors) }}
    >
      <View className="gap-0.5 flex-1">
        <Text className="font-ui-semibold text-text" style={{ fontSize: rf(15) }} numberOfLines={1}>{nameOf(s)}</Text>
        <Text className="font-ui text-text-2" style={{ fontSize: rf(13) }}>
          <Text className={due.late ? "font-ui-semibold text-warning" : "font-ui-medium text-text"}>{due.text}</Text> · {often}
          {s.status === "at_risk" ? " · At risk" : ""}
        </Text>
      </View>
      <MoneyText cents={Math.abs(s.averageAmount)} className="font-ui-semibold text-text" mask={false} style={{ fontSize: rf(15) }} />
      <ChevronRight size={15} color={colors["text-3"]} strokeWidth={2} />
    </Pressable>
  );
}

/**
 * A bill's own sheet: its next date, its name and amount when it was added
 * by hand (a detected one's come from its charges), spreading a prepaid
 * plan, and removing it.
 */
function BillSheet({ stream: open, onClose, onRemove }: { stream: RecurringStream | null; onClose: () => void; onRemove: (s: RecurringStream) => void }) {
  // Keeps its content while it slides away.
  const last = useRef<RecurringStream | null>(null);
  if (open) last.current = open;
  const s = last.current;
  return s ? <BillForm key={`${s.id}:${open ? "open" : ""}`} s={s} visible={open != null} onClose={onClose} onRemove={onRemove} /> : null;
}

function BillForm({ s, visible, onClose, onRemove }: { s: RecurringStream; visible: boolean; onClose: () => void; onRemove: (s: RecurringStream) => void }) {
  const rf = useRF();
  const update = useUpdateBill();
  const initial = nextDueDate(s);
  const [name, setName] = useState(nameOf(s));
  const [amount, setAmount] = useState((Math.abs(s.averageAmount) / 100).toFixed(2));
  const [date, setDate] = useState<Date | null>(initial ? new Date(`${initial}T00:00:00`) : null);
  const [error, setError] = useState<string | null>(null);
  const expense = s.averageAmount < 0;

  function submit() {
    const cents = Math.round(parseFloat(amount.replace(/[$,\s]/g, "")) * 100);
    if (s.isManual && (!name.trim() || !Number.isFinite(cents) || cents <= 0)) return setError("Fill in a name and an amount.");
    const next = date ? toDateString(date) : null;
    const patch = {
      ...(next && next !== initial ? { manualNextDueDate: next } : {}),
      ...(s.isManual && name.trim() !== nameOf(s) ? { description: name.trim() } : {}),
      ...(s.isManual && cents !== Math.abs(s.averageAmount) ? { amount: cents } : {}),
    };
    if (Object.keys(patch).length === 0) return onClose();
    setError(null);
    update.mutate({ id: s.id, ...patch }, { onSuccess: onClose, onError: () => setError("Couldn't save the changes. Try again.") });
  }

  return (
    <FormSheet
      visible={visible}
      onClose={onClose}
      title={nameOf(s)}
      description={s.isManual ? "You added this one." : `Found from your transactions, usually ${formatCents(Math.abs(s.averageAmount))}.`}
      onSubmit={submit}
      submitLabel="Save"
      submitting={update.isPending}
      error={error}
    >
      {s.isManual && (
        <>
          <SheetField label="Name">
            <SheetInput value={name} onChangeText={setName} maxLength={120} />
          </SheetField>
          <SheetField label="Amount">
            <SheetAmountInput value={amount} onChangeText={setAmount} />
          </SheetField>
        </>
      )}
      <SheetField label={expense ? "Next due" : "Next expected"}>
        <SheetDateRow value={date} onChange={setDate} />
      </SheetField>
      {(s.amortizeMonthly || s.frequency === "annual" || s.frequency === "quarterly") && expense && <AmortizeChip stream={s} />}
      <Pressable onPress={() => onRemove(s)} accessibilityRole="button" className="self-start justify-center active:opacity-70" style={{ minHeight: 44 }}>
        <Text className="font-ui-semibold text-negative" style={{ fontSize: rf(15) }}>{expense ? "Remove bill" : "Remove"}</Text>
      </Pressable>
    </FormSheet>
  );
}

// MOBILE_DESIGN.md §5.7 -- what bills cost a month, then each one by when
// it's next due. Money that comes in on a schedule has its own list.
export default function SubscriptionsScreen() {
  const rf = useRF();
  const contentTop = useScreenContentTop();
  const { data, isLoading, isError, refetch } = useSubscriptions();
  const deleteSubscription = useDeleteSubscription();
  const [addOpen, setAddOpen] = useState(false);
  const [openId, setOpenId] = useState<string | null>(null);
  const all = data?.streams ?? [];
  const bills = byNextDue(all.filter(isActiveExpenseStream));
  const income = byNextDue(all.filter((s) => s.averageAmount >= 0 && s.status !== "cancelled"));
  const today = todayISO();

  function confirmRemove(s: RecurringStream) {
    // A bill you added is deleted outright; a detected one is only dismissed and can be restored below.
    const detail = s.isManual
      ? "This deletes the bill. Transactions it already posted stay in your history."
      : "You can bring it back from Dismissed at the end of this list. Transactions it already posted stay in your history.";
    Alert.alert(`Remove "${s.description ?? s.merchantKey}"?`, detail, [
      { text: "Cancel", style: "cancel" },
      { text: "Remove", style: "destructive", onPress: () => deleteSubscription.mutate(s.id, { onSuccess: () => setOpenId(null), onError: () => Alert.alert("Couldn't remove it", "Check your connection and try again.") }) },
    ]);
  }

  // Everything in the list below (@tally/core/subscriptionMath), as on web's Bills page.
  const { total: monthlyTotal, subscriptions, added } = billsMonthlyTotal(all);

  return (
    <View className="flex-1 bg-canvas" style={{ paddingTop: contentTop }}>
    <Stack.Screen options={{ headerRight: () => <HeaderTextAction label="Add" onPress={() => setAddOpen(true)} />, unstable_headerRightItems: () => [{ type: "custom", element: <HeaderTextAction label="Add" onPress={() => setAddOpen(true)} />, hidesSharedBackground: true }] }} />
    <TitledScroll title="Bills" className="flex-1" showsVerticalScrollIndicator={false} bounces={false} overScrollMode="never" contentContainerStyle={{ paddingHorizontal: 20, gap: 20, paddingBottom: 40 }}>
      {data && bills.length > 0 && (
        <Card className="p-5 gap-1">
          <Text className="font-ui-medium text-text-2" style={{ fontSize: rf(14) }}>Your bills</Text>
          <View className="flex-row items-baseline flex-wrap" style={{ columnGap: 6 }}>
            <MoneyText cents={Math.round(monthlyTotal)} className="font-display text-text" mask={false} style={{ fontSize: rf(30), letterSpacing: tight(30), lineHeight: rf(37) }} />
            <Text className="font-ui-medium text-text-2" style={{ fontSize: rf(15) }}>a month</Text>
          </View>
          <Text className="font-ui text-text-2" style={{ fontSize: rf(14), lineHeight: rf(19), fontVariant: ["tabular-nums"] }}>
            {formatCents(Math.round(monthlyTotal * 12))} a year
            {subscriptions > 0 && added > 0 ? `. ${formatCents(Math.round(subscriptions))} found by Tally, ${formatCents(Math.round(added))} you added.` : ""}
          </Text>
        </Card>
      )}

      {isLoading ? (
        <SkeletonList rows={5} />
      ) : isError && !data ? (
        <NotLoaded onRetry={refetch} />
      ) : (
        <>
          <Card className="px-5">
            {bills.map((s, i) => (
              <StreamRow key={s.id} s={s} first={i === 0} today={today} onPress={() => setOpenId(s.id)} />
            ))}
            {bills.length === 0 && <Text className="font-ui text-text-2 py-4" style={{ fontSize: rf(14), lineHeight: rf(20) }}>No bills found yet. Paid in irregular lump sums, like rent prepaid ahead? Tap Add to track it.</Text>}
          </Card>
          {income.length > 0 && (
            <View className="gap-2.5">
              <Text className="font-ui-semibold text-text-2 px-1" style={{ fontSize: rf(14) }}>Money coming in</Text>
              <Card className="px-5">
                {income.map((s, i) => (
                  <StreamRow key={s.id} s={s} first={i === 0} today={today} onPress={() => setOpenId(s.id)} />
                ))}
              </Card>
            </View>
          )}
        </>
      )}
      <DismissedGroup />
    </TitledScroll>
    <BillSheet stream={all.find((s) => s.id === openId) ?? null} onClose={() => setOpenId(null)} onRemove={confirmRemove} />
    <AddBillSheet visible={addOpen} onClose={() => setAddOpen(false)} />
    </View>
  );
}

/**
 * Bills the person dismissed ("This won't recur" on Overview, or Remove on a
 * detected bill), collapsed by default at the end of the list, each with
 * Restore. A bill they added themselves is deleted on removal, so it never
 * appears here.
 */
function DismissedGroup() {
  const colors = useThemeColors();
  const rf = useRF();
  const { data: dismissed = [] } = useDismissedSubscriptions();
  const restore = useRestoreSubscription();
  const [open, setOpen] = useState(false);
  if (dismissed.length === 0) return null;
  const Chevron = open ? ChevronDown : ChevronRight;
  return (
    <View className="gap-2.5">
      <Pressable
        onPress={() => setOpen((v) => !v)}
        className="flex-row items-center gap-1.5"
        hitSlop={8}
        accessibilityRole="button"
        accessibilityState={{ expanded: open }}
        accessibilityLabel={`Dismissed, ${dismissed.length}`}
      >
        <Text className="font-ui-semibold text-text-3" style={{ fontSize: rf(14) }}>
          Dismissed ({dismissed.length})
        </Text>
        <Chevron size={14} color={colors["text-3"]} strokeWidth={2} />
      </Pressable>
      {open && (
        <Card className="px-5">
          {dismissed.map((s, i) => (
            <View key={s.id} className="flex-row items-center gap-3 py-3.5" style={i > 0 ? { borderTopWidth: 1, borderTopColor: hairline(colors) } : undefined}>
              <View className="flex-1 gap-0.5">
                <Text className="font-ui-medium text-text" style={{ fontSize: rf(15) }} numberOfLines={1}>{s.description ?? s.merchantKey}</Text>
                <Text className="font-ui text-text-3" style={{ fontSize: rf(12) }} numberOfLines={1}>
                  Usually <MoneyText cents={s.averageAmount} signed mask={false} className="font-ui text-text-3" style={{ fontSize: rf(12) }} />
                </Text>
              </View>
              <Pressable
                onPress={() => restore.mutate(s.id)}
                disabled={restore.isPending && restore.variables === s.id}
                hitSlop={10}
                accessibilityRole="button"
                accessibilityLabel={`Restore ${s.description ?? s.merchantKey}`}
              >
                <Text className="font-ui-semibold text-brand" style={{ fontSize: rf(14) }}>Restore</Text>
              </Pressable>
            </View>
          ))}
        </Card>
      )}
    </View>
  );
}

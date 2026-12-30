import { useRef, useState } from "react";
import { KeyboardAvoidingView, Platform, ScrollView, View } from "react-native";
import { useLocalSearchParams } from "expo-router";
import { CompactBar, LargeTitle, useLargeTitle } from "@/components/ui/LargeTitle";
import { NativeSegmented } from "@/components/ui/NativeSegmented";
import { useScreenContentTop } from "@/components/ui/ScreenHeader";
import { YearEndGoal } from "@/components/goals/YearEndGoal";
import { RetirementGoal } from "@/components/goals/RetirementGoal";

type View_ = "year" | "retirement";

const TABS: { value: View_; label: string }[] = [
  { value: "year", label: "Year-end goal" },
  { value: "retirement", label: "Retirement" },
];

/**
 * Goals: the year-end net worth goal and the early-retirement planner, a
 * tab each (mobile v2.12.0 folded Early retirement in; web's /goals does
 * the same). ?view=retirement opens the planner -- where tally:// links to
 * /fire land. One scroll for both, so the native switch stays mounted and
 * slides between them.
 */
export default function GoalsScreen() {
  const contentTop = useScreenContentTop(6);
  const params = useLocalSearchParams<{ view?: string }>();
  const [view, setView] = useState<View_>(params.view === "retirement" ? "retirement" : "year");
  // A finger on a chart or slider holds the page still.
  const [locked, setLocked] = useState(false);
  const { collapsed, scrollProps, onLayout } = useLargeTitle();
  const scroll = useRef<ScrollView>(null);

  function show(next: View_) {
    if (next === view) return;
    setLocked(false);
    setView(next);
    scroll.current?.scrollTo({ y: 0, animated: false });
  }
  const tabs = (compact: boolean) => <NativeSegmented options={TABS} value={view} onChange={show} label="Goal" compact={compact} />;

  return (
    <View className="flex-1 bg-canvas" style={{ paddingTop: contentTop }}>
      <CompactBar visible={collapsed} width={250}>{tabs(true)}</CompactBar>
      <KeyboardAvoidingView behavior={Platform.OS === "ios" ? "padding" : "height"} style={{ flex: 1 }}>
        <ScrollView
          ref={scroll}
          {...scrollProps}
          scrollEnabled={!locked}
          showsVerticalScrollIndicator={false}
          keyboardShouldPersistTaps="handled"
          contentContainerStyle={{ paddingHorizontal: 20, paddingBottom: 40, gap: 16 }}
        >
          <LargeTitle title="Goals" onLayout={onLayout}>{tabs(false)}</LargeTitle>
          {view === "retirement" ? <RetirementGoal onLock={setLocked} /> : <YearEndGoal onLock={setLocked} />}
        </ScrollView>
      </KeyboardAvoidingView>
    </View>
  );
}

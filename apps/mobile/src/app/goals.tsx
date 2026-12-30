import { useRef, useState } from "react";
import { KeyboardAvoidingView, Platform, ScrollView, View } from "react-native";
import { useLocalSearchParams } from "expo-router";
import { CompactBar, CompactTitle, LargeTitle, useLargeTitle } from "@/components/ui/LargeTitle";
import { NativeSegmented } from "@/components/ui/NativeSegmented";
import { useScreenContentTop } from "@/components/ui/ScreenHeader";
import { YearEndGoal } from "@/components/goals/YearEndGoal";
import { RetirementGoal } from "@/components/goals/RetirementGoal";
import { useCalmLook } from "@/lib/look";

type View_ = "year" | "retirement";

const TABS: { value: View_; label: string }[] = [
  { value: "year", label: "Year-end goal" },
  { value: "retirement", label: "Retirement" },
];

/**
 * The year-end net worth goal, and the early-retirement planner at
 * ?view=retirement (where tally:// links to /fire land). In the new look
 * they're two screens, as they're two cards on Plan. In the classic one
 * they're one screen, Goals, with a switch; one scroll holds both, so the
 * native switch stays mounted and slides between them.
 */
export default function GoalsScreen() {
  const contentTop = useScreenContentTop();
  const calm = useCalmLook();
  const asked: View_ = useLocalSearchParams<{ view?: string }>().view === "retirement" ? "retirement" : "year";
  const [picked, setPicked] = useState<View_>(asked);
  const view = calm ? asked : picked;
  // A finger on a chart or slider holds the page still.
  const [locked, setLocked] = useState(false);
  const { collapsed, scrollProps, onLayout } = useLargeTitle();
  const scroll = useRef<ScrollView>(null);

  function show(next: View_) {
    if (next === view) return;
    setLocked(false);
    setPicked(next);
    scroll.current?.scrollTo({ y: 0, animated: false });
  }
  const tabs = (compact: boolean) => <NativeSegmented options={TABS} value={view} onChange={show} label="Goal" compact={compact} />;
  const title = !calm ? "Goals" : view === "retirement" ? "Early retirement" : "Your goal";

  return (
    <View className="flex-1 bg-canvas" style={{ paddingTop: contentTop }}>
      {calm ? <CompactTitle title={title} visible={collapsed} /> : <CompactBar visible={collapsed} width={250}>{tabs(true)}</CompactBar>}
      <KeyboardAvoidingView behavior={Platform.OS === "ios" ? "padding" : "height"} style={{ flex: 1 }}>
        <ScrollView
          ref={scroll}
          {...scrollProps}
          scrollEnabled={!locked}
          showsVerticalScrollIndicator={false}
          keyboardShouldPersistTaps="handled"
          contentContainerStyle={{ paddingHorizontal: 20, paddingBottom: 40, gap: 16 }}
        >
          <LargeTitle title={title} onLayout={onLayout}>{!calm && tabs(false)}</LargeTitle>
          {view === "retirement" ? <RetirementGoal onLock={setLocked} /> : <YearEndGoal onLock={setLocked} />}
        </ScrollView>
      </KeyboardAvoidingView>
    </View>
  );
}

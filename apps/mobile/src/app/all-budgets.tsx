import BudgetsScreen from "@/app/(tabs)/budgets";
import { PushedTab } from "@/lib/tabScreen";

/** Budgets in the new look, where it opens from Spending instead of having a tab. */
export default function AllBudgets() {
  return (
    <PushedTab title="Budgets">
      <BudgetsScreen />
    </PushedTab>
  );
}

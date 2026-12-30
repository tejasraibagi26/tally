import TransactionsScreen from "@/app/(tabs)/transactions/index";
import { PushedTab } from "@/lib/tabScreen";

/** Transactions in the new look, where it opens from Spending instead of having a tab. */
export default function AllTransactions() {
  return (
    <PushedTab title="Transactions">
      <TransactionsScreen />
    </PushedTab>
  );
}

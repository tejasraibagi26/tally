import { ActionSheetIOS, Alert, Platform } from "react-native";
import { accountKindLabel, kindOptions } from "@tally/core/accountKind";
import type { AccountRow } from "@/lib/queries/accounts";

/** "Credit card", "Savings", "TFSA" -- the effective kind, from @tally/core/accountKind. */
export function accountKind(a: AccountRow): string {
  return accountKindLabel(a.type, a.subtype);
}

/** The bank's own tag, offered as the "from bank" choice when retagging. */
export function bankKindLabel(a: AccountRow): string {
  const plaid = a.plaidSubtype ?? null;
  return !plaid && a.type === "depository" ? "Bank account" : accountKindLabel(a.type, plaid);
}

/**
 * Pick a bank account's kind: the bank's tag, or one of the others (a second
 * checking account kept as savings). iOS gets an action sheet; Android's
 * Alert caps at three buttons, which the list always fits in once Cancel is
 * left to tapping outside.
 */
export function pickKind(account: AccountRow, onPick: (override: string | null) => void) {
  const plaid = (account.plaidSubtype ?? "").toLowerCase();
  const choices: { label: string; value: string | null }[] = [
    { label: `${bankKindLabel(account)} (from bank)`, value: null },
    ...kindOptions(account.type)
      .filter((k) => k !== plaid)
      .map((k) => ({ label: accountKindLabel(account.type, k), value: k })),
  ];
  const title = "Kind of account";
  const message = "Savings don't count toward Safe to spend.";
  if (Platform.OS === "ios") {
    ActionSheetIOS.showActionSheetWithOptions(
      { title, message, options: [...choices.map((c) => c.label), "Cancel"], cancelButtonIndex: choices.length },
      (i) => {
        if (i < choices.length) onPick(choices[i]!.value);
      },
    );
  } else {
    Alert.alert(title, message, choices.map((c) => ({ text: c.label, onPress: () => onPick(c.value) })), { cancelable: true });
  }
}

/** Balances are stored positive for every type -- for a card or loan that's what's owed. */
export function isDebt(a: AccountRow): boolean {
  return a.type === "credit" || a.type === "loan";
}

/** Only when the server sent the bank's tag (web v2.24.0+), so a pick never
 * starts from a guess about what "from bank" means. */
export function canRetag(a: AccountRow): boolean {
  return a.plaidSubtype !== undefined && kindOptions(a.type).length > 0;
}

import { useMemo, useState } from "react";
import { useAccounts } from "@/lib/queries/accounts";
import { useCategories } from "@/lib/queries/categories";
import { useCreateBill } from "@/lib/queries/subscriptions";
import { CategoryPickerSheet } from "@/components/CategoryPickerSheet";
import { SimplePickerSheet } from "@/components/ui/SimplePickerSheet";
import { FormSheet, SheetAmountInput, SheetField, SheetInput, SheetPickerRow } from "@/components/ui/FormSheet";
import { SheetDateRow, toDateString } from "@/components/ui/SheetDateRow";

// Native port of web's AddBillForm.tsx: same fields and API contract
// (useCreateBill -> POST /api/recurring-streams).
export function AddBillSheet({ visible, onClose }: { visible: boolean; onClose: () => void }) {
  const { data: accountsData } = useAccounts();
  const { data: categoriesData } = useCategories();
  const createBill = useCreateBill();

  const accounts = useMemo(
    () => [...(accountsData?.institutions.flatMap((i) => i.accounts) ?? []), ...(accountsData?.unlinkedAccounts ?? [])],
    [accountsData],
  );
  const expenseCategories = useMemo(() => (categoriesData?.categories ?? []).filter((c) => c.kind === "expense"), [categoriesData]);

  const [description, setDescription] = useState("");
  const [amountInput, setAmountInput] = useState("");
  const [accountId, setAccountId] = useState<string | null>(null);
  const [categoryId, setCategoryId] = useState<string | null>(null);
  const [dueDate, setDueDate] = useState<Date | null>(null);
  const [pickingAccount, setPickingAccount] = useState(false);
  const [pickingCategory, setPickingCategory] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Never preselected: the user must choose the account themselves.
  const selectedAccount = accounts.find((a) => a.id === accountId);
  const selectedCategory = expenseCategories.find((c) => c.id === categoryId);

  function handleClose() {
    setDescription("");
    setAmountInput("");
    setAccountId(null);
    setCategoryId(null);
    setDueDate(null);
    setError(null);
    onClose();
  }

  async function submit() {
    const amount = Math.round(parseFloat(amountInput) * 100);
    if (!description.trim() || !selectedAccount || !dueDate || !Number.isFinite(amount) || amount <= 0) {
      setError("Fill in a name, amount, account and next due date.");
      return;
    }
    setError(null);
    try {
      await createBill.mutateAsync({
        description: description.trim(),
        accountId: selectedAccount.id,
        categoryId,
        amount,
        manualNextDueDate: toDateString(dueDate),
      });
      handleClose();
    } catch {
      setError("Couldn't add the bill. Try again.");
    }
  }

  return (
    <FormSheet
      visible={visible}
      onClose={handleClose}
      title="Add a bill"
      description="For a recurring charge Tally hasn't picked up on its own, like rent paid in lump sums."
      onSubmit={submit}
      submitLabel="Add bill"
      submitting={createBill.isPending}
      error={error}
      overlays={
        <>
          <SimplePickerSheet
            visible={pickingAccount}
            onClose={() => setPickingAccount(false)}
            title="Paid from"
            items={accounts.map((a) => ({ id: a.id, label: a.name, sublabel: a.mask ? `····${a.mask}` : undefined }))}
            selectedId={selectedAccount?.id ?? null}
            onSelect={setAccountId}
          />
          <CategoryPickerSheet
            visible={pickingCategory}
            onClose={() => setPickingCategory(false)}
            selectedId={categoryId}
            onSelect={setCategoryId}
            categories={expenseCategories}
          />
        </>
      }
    >
      <SheetField label="Name">
        <SheetInput value={description} onChangeText={setDescription} placeholder="Rent" autoFocus />
      </SheetField>
      <SheetField label="Amount">
        <SheetAmountInput value={amountInput} onChangeText={setAmountInput} />
      </SheetField>
      <SheetField label="Paid from">
        <SheetPickerRow
          value={selectedAccount ? `${selectedAccount.name} ····${selectedAccount.mask ?? "----"}` : null}
          placeholder="Choose account"
          onPress={() => setPickingAccount(true)}
        />
      </SheetField>
      <SheetField label="Category">
        <SheetPickerRow value={selectedCategory?.name} placeholder="Uncategorized" onPress={() => setPickingCategory(true)} />
      </SheetField>
      <SheetField label="Next due">
        <SheetDateRow value={dueDate} onChange={setDueDate} />
      </SheetField>
    </FormSheet>
  );
}

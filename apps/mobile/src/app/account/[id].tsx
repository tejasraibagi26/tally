import { useState } from "react";
import { ScrollView, Switch, Text, View } from "react-native";
import { Stack, useLocalSearchParams, useRouter, type Href } from "expo-router";
import { monthLastDay, shiftMonth } from "@tally/core/budgetMath";
import { Card } from "@/components/ui/Card";
import { FormSheet, SheetField, SheetInput } from "@/components/ui/FormSheet";
import { MoneyText } from "@/components/ui/MoneyText";
import { NotLoaded } from "@/components/ui/NotLoaded";
import { ScreenGlow } from "@/components/ui/ScreenGlow";
import { useScreenContentTop } from "@/components/ui/ScreenHeader";
import { Skeleton, SkeletonList } from "@/components/ui/Skeleton";
import { GoalRow } from "@/components/goals/parts";
import { RecentList } from "@/components/overview/RecentList";
import { accountKind, canRetag, isDebt, pickKind } from "@/lib/accountKind";
import { ago } from "@/lib/connectionState";
import { useAccounts, useUpdateAccountKind, useUpdateAccountNickname } from "@/lib/queries/accounts";
import { useSafeToSpendSettings, useSaveSafeToSpendSettings } from "@/lib/queries/safeToSpend";
import { useTransactions } from "@/lib/queries/transactions";
import { todayISO } from "@/lib/today";
import { hairline } from "@/theme/colors";
import { useThemeColors } from "@/theme/useThemeColors";
import { useRF } from "@/theme/responsiveFont";

/** Where an account's own details live, for the kinds that have a screen. */
function detailLink(type: string, id: string): { label: string; href: Href } | null {
  if (type === "credit") return { label: "Statement and limit", href: `/card/${id}` as Href };
  if (type === "loan") return { label: "Loan details", href: "/loans" as Href };
  if (type === "investment" || type === "brokerage") return { label: "Holdings", href: "/investments" };
  return null;
}

/**
 * One account, from its row on Accounts: balance, latest transactions, then
 * its name, its kind and whether it counts as spending money.
 */
export default function AccountScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();
  const colors = useThemeColors();
  const rf = useRF();
  const contentTop = useScreenContentTop();
  const { data, isLoading, isError, refetch } = useAccounts();
  const settings = useSafeToSpendSettings();
  const saveSettings = useSaveSafeToSpendSettings();
  const rename = useUpdateAccountNickname(id);
  const retag = useUpdateAccountKind(id);

  const thisMonth = `${todayISO().slice(0, 8)}01`;
  const range = { account: id, from: shiftMonth(thisMonth, -2), to: monthLastDay(thisMonth) };
  const transactions = useTransactions(range);
  const recent = transactions.data?.pages[0]?.items.slice(0, 6) ?? [];

  const [renaming, setRenaming] = useState(false);
  const [name, setName] = useState("");
  const [error, setError] = useState<string | null>(null);

  const bank = data?.institutions.find((i) => i.accounts.some((a) => a.id === id));
  const account = bank?.accounts.find((a) => a.id === id) ?? data?.unlinkedAccounts.find((a) => a.id === id);
  // Only cash accounts are listed there; anything else can't be spending money.
  const spending = settings.data?.accounts.find((a) => a.id === id);
  const link = account ? detailLink(account.type, id) : null;

  function saveName() {
    setError(null);
    rename.mutate(name.trim() || null, { onSuccess: () => setRenaming(false), onError: () => setError("Couldn't save the name. Try again.") });
  }

  return (
    <View className="flex-1 bg-canvas" style={{ paddingTop: contentTop }}>
      <Stack.Screen options={{ headerTitle: account?.name ?? "Account" }} />
      <ScreenGlow />
      <ScrollView className="flex-1" showsVerticalScrollIndicator={false} contentContainerStyle={{ paddingHorizontal: 20, gap: 28, paddingBottom: 40 }}>
        {isError && !data ? (
          <NotLoaded onRetry={refetch} />
        ) : isLoading ? (
          <View className="gap-3">
            <Skeleton style={{ width: 200, height: 40 }} />
            <Skeleton style={{ height: 220, borderRadius: 12, marginTop: 8 }} />
          </View>
        ) : !account ? (
          <Text className="font-ui text-text-2" style={{ fontSize: rf(14) }}>This account isn&apos;t connected anymore.</Text>
        ) : (
          <>
            <View className="gap-1">
              <Text className="font-ui-medium text-text-2" style={{ fontSize: rf(13.5) }}>{isDebt(account) ? "You owe" : "Balance"}</Text>
              {account.currentBalance == null ? (
                <Text className="font-ui text-text-2" style={{ fontSize: rf(16) }}>The bank hasn&apos;t sent a balance.</Text>
              ) : (
                <View className="flex-row items-baseline gap-2">
                  <MoneyText cents={account.currentBalance} className="font-display text-text" style={{ fontSize: rf(38), lineHeight: rf(43) }} />
                  {account.currency !== data!.totals.currency && <Text className="font-ui-medium text-text-2" style={{ fontSize: rf(14) }}>{account.currency}</Text>}
                </View>
              )}
              <Text className="font-ui text-text-2" style={{ fontSize: rf(13.5), lineHeight: rf(19) }}>
                {[bank ? (bank.institutionName ?? "Bank") : "Not linked to a bank", account.mask && `····${account.mask}`, bank?.lastSyncedAt && `synced ${ago(bank.lastSyncedAt)}`].filter(Boolean).join(" · ")}
              </Text>
              {!isDebt(account) && account.availableBalance != null && account.availableBalance !== account.currentBalance && (
                <Text className="font-ui text-text-2" style={{ fontSize: rf(13.5) }}>
                  <MoneyText cents={account.availableBalance} className="font-ui-semibold text-text" style={{ fontSize: rf(13.5) }} /> available
                </Text>
              )}
            </View>

            {transactions.isLoading ? (
              <SkeletonList rows={4} />
            ) : (
              <RecentList
                title="Latest transactions"
                items={recent}
                empty={transactions.isError ? "Couldn't load transactions." : "None in the last three months."}
                onViewAll={() => router.push({ pathname: "/(tabs)/transactions", params: range })}
              />
            )}

            <View className="gap-4">
              <Text className="font-ui-semibold text-text" style={{ fontSize: rf(18) }} accessibilityRole="header">Settings</Text>
              <Card className="px-5">
                <GoalRow
                  first
                  label="Name"
                  value={account.name}
                  accessibilityLabel={`Rename ${account.name}`}
                  onPress={() => {
                    setName(account.nickname ?? "");
                    setError(null);
                    setRenaming(true);
                  }}
                />
                <GoalRow
                  label="Type"
                  value={retag.isPending ? "Saving…" : accountKind(account)}
                  onPress={canRetag(account) && !retag.isPending ? () => pickKind(account, (next) => retag.mutate(next)) : undefined}
                  accessibilityLabel={`Type: ${accountKind(account)}`}
                />
                {spending && (
                  <View className="flex-row items-center gap-3 min-h-[52px] py-3" style={{ borderTopWidth: 1, borderTopColor: hairline(colors) }}>
                    <View className="flex-1 gap-0.5">
                      <Text className="font-ui text-text" style={{ fontSize: rf(15) }}>Counts as spending money</Text>
                      <Text className="font-ui text-text-2" style={{ fontSize: rf(13) }}>Part of Safe to spend</Text>
                    </View>
                    <Switch
                      style={{ alignSelf: "center" }}
                      accessibilityLabel="Counts as spending money"
                      value={saveSettings.isPending ? (saveSettings.variables?.accounts?.[id] ?? spending.counts) : spending.counts}
                      onValueChange={(counts) => saveSettings.mutate({ accounts: { [id]: counts } })}
                      trackColor={{ false: colors["border-strong"], true: colors.brand }}
                      ios_backgroundColor={colors["border-strong"]}
                    />
                  </View>
                )}
                {link && <GoalRow label={link.label} onPress={() => router.push(link.href)} />}
              </Card>
              {(retag.isError || saveSettings.isError) && <Text className="font-ui text-negative px-1" style={{ fontSize: rf(13) }} accessibilityLiveRegion="polite">Couldn&apos;t save that. Try again.</Text>}
            </View>
          </>
        )}
      </ScrollView>

      <FormSheet
        visible={renaming}
        onClose={() => setRenaming(false)}
        title="Rename account"
        description={account ? `Your bank calls it ${account.realName}. Leave this empty to use that name.` : undefined}
        onSubmit={saveName}
        submitLabel="Save name"
        submitting={rename.isPending}
        error={error}
      >
        <SheetField label="Name">
          <SheetInput value={name} onChangeText={setName} placeholder={account?.realName} maxLength={60} autoFocus returnKeyType="done" onSubmitEditing={saveName} />
        </SheetField>
      </FormSheet>
    </View>
  );
}

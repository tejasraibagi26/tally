import { useRef, useState } from "react";
import { Alert, Pressable, ScrollView, Switch, Text, View } from "react-native";
import { ChevronRight, Wand2 } from "lucide-react-native";
import { summarizeActions, summarizeMatch } from "@tally/core/ruleSummary";
import { CategoryPickerSheet } from "@/components/CategoryPickerSheet";
import { Card } from "@/components/ui/Card";
import { EmptyState } from "@/components/ui/EmptyState";
import { FormSheet, SheetField, SheetInput, SheetPickerRow } from "@/components/ui/FormSheet";
import { NotLoaded } from "@/components/ui/NotLoaded";
import { ScreenGlow } from "@/components/ui/ScreenGlow";
import { useScreenContentTop } from "@/components/ui/ScreenHeader";
import { SkeletonList } from "@/components/ui/Skeleton";
import { useAccounts } from "@/lib/queries/accounts";
import { useCategories } from "@/lib/queries/categories";
import { useDeleteRule, useRules, useUpdateRule, type Rule } from "@/lib/queries/rules";
import { hairline } from "@/theme/colors";
import { useThemeColors } from "@/theme/useThemeColors";
import { useRF } from "@/theme/responsiveFont";

/**
 * The rules "Always use this category" makes, which mobile could create but
 * never show: turn one off, change its category or tag, or delete it. Writing
 * a rule from scratch stays on web.
 */
export default function RulesScreen() {
  const colors = useThemeColors();
  const rf = useRF();
  const contentTop = useScreenContentTop();
  const { data, isLoading, isError, refetch } = useRules();
  const categories = useCategories().data?.categories ?? [];
  const accounts = useAccounts().data;
  const update = useUpdateRule();
  const [openId, setOpenId] = useState<string | null>(null);

  const categoryName = (id: string) => categories.find((c) => c.id === id)?.name;
  const accountName = (id: string) => [...(accounts?.institutions.flatMap((i) => i.accounts) ?? []), ...(accounts?.unlinkedAccounts ?? [])].find((a) => a.id === id)?.name;
  const rules = data?.rules ?? [];

  return (
    <View className="flex-1 bg-canvas" style={{ paddingTop: contentTop }}>
      <ScreenGlow />
      <ScrollView className="flex-1" showsVerticalScrollIndicator={false} contentContainerStyle={{ paddingHorizontal: 20, gap: 16, paddingBottom: 40 }}>
        {isLoading ? (
          <SkeletonList rows={4} avatar={false} />
        ) : isError && !data ? (
          <NotLoaded onRetry={refetch} />
        ) : rules.length === 0 ? (
          <Card className="py-10 px-5">
            <EmptyState icon={Wand2} title="No rules yet" description="Turn on “Always use my pick” while reviewing a transaction and Tally files that merchant the same way from then on. It shows up here." />
          </Card>
        ) : (
          <>
            <Text className="font-ui text-text-2 px-1" style={{ fontSize: rf(13.5), lineHeight: rf(19) }}>What Tally does on its own when a transaction matches. If two set a category, the one higher up wins.</Text>
            <Card className="px-5">
              {rules.map((r, i) => {
                const when = summarizeMatch(r.match, { accountName });
                const then = summarizeActions(r.actions, categoryName);
                return (
                  <View key={r.id} className="flex-row items-center gap-3" style={i > 0 ? { borderTopWidth: 1, borderTopColor: hairline(colors) } : undefined}>
                    <Pressable onPress={() => setOpenId(r.id)} accessibilityRole="button" accessibilityLabel={`${when}, ${then}. Edit`} className="flex-1 flex-row items-center gap-2 py-3.5 active:opacity-70">
                      <View className="flex-1 gap-0.5" style={{ opacity: r.enabled ? 1 : 0.6 }}>
                        <Text className="font-ui-semibold text-text" style={{ fontSize: rf(15) }}>{when}</Text>
                        <Text className="font-ui text-text-2" style={{ fontSize: rf(13.5) }}>{then}</Text>
                      </View>
                      <ChevronRight size={15} color={colors["text-3"]} strokeWidth={2.2} />
                    </Pressable>
                    <Switch
                      style={{ alignSelf: "center" }}
                      accessibilityLabel={`Rule on: ${when}`}
                      value={update.isPending && update.variables?.id === r.id ? (update.variables.enabled ?? r.enabled) : r.enabled}
                      onValueChange={(enabled) => update.mutate({ id: r.id, enabled }, { onError: () => Alert.alert("Couldn't change the rule", "Check your connection and try again.") })}
                      trackColor={{ false: colors["border-strong"], true: colors.brand }}
                      ios_backgroundColor={colors["border-strong"]}
                    />
                  </View>
                );
              })}
            </Card>
          </>
        )}
      </ScrollView>
      <RuleSheet rule={rules.find((r) => r.id === openId) ?? null} onClose={() => setOpenId(null)} when={(r) => summarizeMatch(r.match, { accountName })} categoryName={categoryName} />
    </View>
  );
}

type SheetProps = { onClose: () => void; when: (r: Rule) => string; categoryName: (id: string) => string | undefined };

function RuleSheet({ rule, ...rest }: SheetProps & { rule: Rule | null }) {
  // Keeps its content while it slides away.
  const last = useRef<Rule | null>(null);
  if (rule) last.current = rule;
  return last.current ? <RuleForm key={`${last.current.id}:${rule ? "open" : ""}`} rule={last.current} visible={rule != null} {...rest} /> : null;
}

function RuleForm({ rule, visible, onClose, when, categoryName }: SheetProps & { rule: Rule; visible: boolean }) {
  const colors = useThemeColors();
  const rf = useRF();
  const update = useUpdateRule();
  const remove = useDeleteRule();
  const [categoryId, setCategoryId] = useState<string | null>(rule.actions.setCategoryId ?? null);
  const [tag, setTag] = useState(rule.actions.addTag ?? "");
  const [past, setPast] = useState(false);
  const [picking, setPicking] = useState(false);
  const [error, setError] = useState<string | null>(null);

  function submit() {
    // The rest of what it does (exclude, transfer, split) is kept as it is.
    const actions = { ...rule.actions, setCategoryId: categoryId ?? undefined, addTag: tag.trim() || undefined };
    if (!Object.values(actions).some(Boolean)) return setError("Pick a category or a tag, or delete the rule.");
    setError(null);
    update.mutate({ id: rule.id, actions, ...(past ? { applyToExisting: true } : {}) }, { onSuccess: onClose, onError: () => setError("Couldn't save the rule. Try again.") });
  }
  function confirmDelete() {
    Alert.alert("Delete this rule?", "New transactions stop following it. Ones it already changed stay as they are.", [
      { text: "Cancel", style: "cancel" },
      { text: "Delete", style: "destructive", onPress: () => remove.mutate(rule.id, { onSuccess: onClose, onError: () => setError("Couldn't delete the rule. Try again.") }) },
    ]);
  }

  return (
    <FormSheet
      visible={visible}
      onClose={onClose}
      title="Edit rule"
      description={when(rule)}
      onSubmit={submit}
      submitLabel="Save rule"
      submitting={update.isPending}
      error={error}
      overlays={<CategoryPickerSheet visible={picking} onClose={() => setPicking(false)} selectedId={categoryId} onSelect={setCategoryId} clearLabel="Don't set a category" />}
    >
      <SheetField label="Category">
        <SheetPickerRow value={categoryId ? (categoryName(categoryId) ?? "Unknown category") : null} placeholder="Don't set a category" onPress={() => setPicking(true)} />
      </SheetField>
      <SheetField label="Tag">
        <SheetInput value={tag} onChangeText={setTag} placeholder="None" maxLength={40} autoCapitalize="none" />
      </SheetField>
      <View className="flex-row items-center gap-3">
        <Text className="font-ui text-text flex-1" style={{ fontSize: rf(14.5) }}>Change past transactions too</Text>
        <Switch style={{ alignSelf: "center" }} accessibilityLabel="Change past transactions too" value={past} onValueChange={setPast} trackColor={{ false: colors["border-strong"], true: colors.brand }} ios_backgroundColor={colors["border-strong"]} />
      </View>
      <Pressable onPress={remove.isPending ? undefined : confirmDelete} accessibilityRole="button" className="self-start justify-center active:opacity-70" style={{ minHeight: 44 }}>
        <Text className="font-ui-semibold text-negative" style={{ fontSize: rf(14.5) }}>Delete rule</Text>
      </Pressable>
    </FormSheet>
  );
}

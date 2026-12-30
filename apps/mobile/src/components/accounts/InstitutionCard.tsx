import { useState } from "react";
import { View, Text, ActivityIndicator, Pressable } from "react-native";
import { useRouter, type Href } from "expo-router";
import { MoreHorizontal, ChevronDown, ChevronRight, ChevronUp } from "lucide-react-native";
import { Card } from "@/components/ui/Card";
import { MoneyText } from "@/components/ui/MoneyText";
import type { Institution, AccountRow } from "@/lib/queries/accounts";
import { accountKind, isDebt } from "@/lib/accountKind";
import { ago, type ConnectionAction, type ConnectionState, type ConnectionTone } from "@/lib/connectionState";
import { hairline, withAlpha } from "@/theme/colors";
import { useThemeColors } from "@/theme/useThemeColors";
import { useRF } from "@/theme/responsiveFont";
import { BusyLabel } from "@/components/ui/BusyIcon";

type Colors = ReturnType<typeof useThemeColors>;

/** Healthy cards with more accounts than this show the first few plus "+N more". */
const PREVIEW_ROWS = 3;

export function toneColor(colors: Colors, tone: ConnectionTone): string {
  return tone === "neutral" ? colors["text-3"]! : colors[tone]!;
}

export function toneSubtle(colors: Colors, tone: ConnectionTone): string {
  return tone === "neutral" ? colors.sunken! : colors[`${tone}-subtle`]!;
}

/**
 * A state's action button, always drawn in that state's own color, so an
 * amber "Sync now" reads as the same severity as the amber notice it sits in.
 * Remove is the one neutral exception: it's an alternative, not the fix.
 */
export function StateButton({
  action,
  tone,
  pending,
  onPress,
  grow,
  compact,
}: {
  action: ConnectionAction;
  tone: ConnectionTone;
  pending?: boolean;
  onPress: () => void;
  grow?: boolean;
  /** 32 high instead of 36, for tight rows like Overview's Needs you card. */
  compact?: boolean;
}) {
  const colors = useThemeColors();
  const rf = useRF();
  const neutral = action.kind === "remove";
  const bg = neutral ? colors.raised : tone === "brand" ? colors["brand-fill"] : toneColor(colors, tone);
  const fg = neutral ? colors.text : tone === "brand" ? colors["on-brand"] : colors["on-tone"];
  return (
    <Pressable
      onPress={onPress}
      disabled={pending}
      accessibilityRole="button"
      accessibilityLabel={action.label}
      className={`${compact ? "h-8 px-3.5" : "h-9 px-4"} rounded-full border-button border-ink items-center justify-center active:opacity-80`}
      style={{ backgroundColor: bg, minWidth: 64, flexGrow: grow ? 1 : 0, flexShrink: 0, opacity: pending ? 0.75 : 1 }}
    >
      <BusyLabel busy={!!pending} color={fg!}>
        <Text className="font-ui-semibold" style={{ color: fg, fontSize: rf(13) }}>{action.label}</Text>
      </BusyLabel>
    </Pressable>
  );
}

function StatusDot({ tone, busy }: { tone: ConnectionTone; busy: boolean }) {
  const colors = useThemeColors();
  if (busy) return <ActivityIndicator size="small" color={colors["text-3"]} style={{ transform: [{ scale: 0.6 }], width: 10, height: 10 }} />;
  return <View style={{ width: 6, height: 6, borderRadius: 3, backgroundColor: toneColor(colors, tone) }} />;
}

/**
 * One connection: header (avatar, full name, status line), at most one
 * notice with its action, then the account rows and total. How loud the
 * card is comes entirely from `state` (lib/connectionState.ts).
 */
export function InstitutionCard({
  institution,
  state,
  onAction,
  onOpenMenu,
  baseCurrency,
}: {
  institution: Institution;
  state: ConnectionState;
  onAction: (action: ConnectionAction) => void;
  onOpenMenu: () => void;
  baseCurrency?: string;
}) {
  const colors = useThemeColors();
  const rf = useRF();
  // false = the state's default (blocked cards collapsed, others previewed).
  const [expanded, setExpanded] = useState(false);
  const name = institution.institutionName ?? "Unknown";
  const initial = name.charAt(0).toUpperCase();
  const accent = toneColor(colors, state.tone);
  const loud = state.level === "act" || state.level === "blocked";
  const statusColor = state.level === "quiet" || state.busy ? colors["text-3"] : accent;

  const accounts = institution.accounts;
  const isCollapsed = !expanded && state.collapsed;
  const visibleRows = isCollapsed ? [] : expanded ? accounts : accounts.slice(0, PREVIEW_ROWS);
  const canShrink = expanded && (state.collapsed || accounts.length > PREVIEW_ROWS);
  const hiddenCount = accounts.length - visibleRows.length;
  const mixedCurrency = !!baseCurrency && accounts.some((a) => a.currency !== baseCurrency);

  return (
    <Card className="overflow-hidden" style={loud ? { borderWidth: 1, borderColor: withAlpha(accent, 0.35) } : undefined}>
      <View className="flex-row items-center justify-between px-5 pt-[18px] pb-3.5">
        <View className="flex-row items-center gap-3 flex-1 pr-3">
          <View className="w-8 h-8 rounded-full items-center justify-center" style={{ backgroundColor: loud ? toneSubtle(colors, state.tone) : colors["brand-subtle"] }}>
            <Text className="font-ui-semibold" style={{ fontSize: rf(13), color: loud ? accent : colors.brand }}>{initial}</Text>
          </View>
          <View className="flex-1">
            <Text className="font-ui-semibold text-text" style={{ fontSize: rf(15) }} numberOfLines={1}>{name}</Text>
            <View className="flex-row items-center gap-1.5 mt-0.5">
              <StatusDot tone={state.tone} busy={state.busy} />
              <Text className="font-ui" style={{ fontSize: rf(12), color: statusColor }} numberOfLines={1}>{state.statusLine}</Text>
            </View>
          </View>
        </View>
        {/* Opens InstitutionActionsSheet (Sync now / Manage access / Revoke).
            "⋯" is the established "more actions" affordance and matches
            components/plaid/ItemActionsMenu.tsx's web equivalent. */}
        <Pressable onPress={onOpenMenu} hitSlop={8} accessibilityLabel="Connection actions" className="w-7 h-7 rounded-full items-center justify-center bg-sunken">
          <MoreHorizontal size={16} color={colors["text-2"]} strokeWidth={1.75} />
        </Pressable>
      </View>

      {state.notice && (
        <Notice
          tone={state.tone}
          title={state.notice.title}
          body={state.notice.body}
          // Two choices (revoked) go on their own row beneath; one sits inside the notice, under its text.
          inlineAction={!state.secondaryAction ? state.action : undefined}
          pending={state.actionPending}
          onAction={onAction}
        />
      )}
      {state.notice && state.action && state.secondaryAction && (
        <View className="flex-row gap-2 px-4 pb-2">
          <StateButton action={state.action} tone={state.tone} pending={state.actionPending} onPress={() => onAction(state.action!)} grow />
          <StateButton action={state.secondaryAction} tone={state.tone} onPress={() => onAction(state.secondaryAction!)} />
        </View>
      )}

      <View style={state.notice ? { marginTop: 6 } : undefined}>
        {visibleRows.map((a, i) => (
          <AccountLine key={a.id} account={a} showTopBorder={i > 0} dim={state.dimBalances} baseCurrency={baseCurrency} />
        ))}
      </View>

      {hiddenCount > 0 && !isCollapsed && (
        <Pressable onPress={() => setExpanded(true)} className="flex-row items-center gap-1 px-5 py-3" style={{ borderTopWidth: 1, borderTopColor: hairline(colors) }}>
          <Text className="font-ui-medium text-text-2" style={{ fontSize: rf(13) }}>+{hiddenCount} more account{hiddenCount === 1 ? "" : "s"}</Text>
          <ChevronDown size={14} color={colors["text-2"]} strokeWidth={2} />
        </Pressable>
      )}

      {accounts.length > 0 && (
        <Pressable
          onPress={() => setExpanded(isCollapsed)}
          disabled={!isCollapsed && !canShrink}
          className="flex-row items-center justify-between px-5 py-3.5"
          style={visibleRows.length > 0 || hiddenCount > 0 ? { borderTopWidth: 1, borderTopColor: hairline(colors) } : undefined}
        >
          <View className="flex-row items-center gap-1 flex-1 pr-3">
            <Text className="font-ui-medium text-text-2" style={{ fontSize: rf(13) }} numberOfLines={1}>
              {isCollapsed
                ? `${accounts.length} account${accounts.length === 1 ? "" : "s"}${state.dimBalances ? ` · as of ${ago(institution.lastSyncedAt)}` : ""}`
                : state.dimBalances
                  ? `Total as of ${ago(institution.lastSyncedAt)}`
                  : "Total"}
            </Text>
            {isCollapsed && <ChevronDown size={14} color={colors["text-3"]} strokeWidth={2} />}
            {canShrink && <ChevronUp size={14} color={colors["text-3"]} strokeWidth={2} />}
          </View>
          <View className="flex-row items-baseline gap-1.5" style={{ flexShrink: 0 }}>
            <MoneyText cents={institution.total} className={`font-ui-semibold ${state.dimBalances ? "text-text-3" : "text-text"}`} style={{ fontSize: rf(15) }} />
            {/* The rows are each labeled in their own currency, so a
                mixed-currency connection's total would otherwise look like it
                disagrees with them -- name the currency it was converted into. */}
            {mixedCurrency && <Text className="font-ui-medium text-text-3" style={{ fontSize: rf(12) }}>{baseCurrency}</Text>}
          </View>
        </Pressable>
      )}
    </Card>
  );
}

function Notice({
  tone,
  title,
  body,
  inlineAction,
  pending,
  onAction,
}: {
  tone: ConnectionTone;
  title: string;
  body: string;
  inlineAction?: ConnectionAction;
  pending: boolean;
  onAction: (action: ConnectionAction) => void;
}) {
  const colors = useThemeColors();
  const rf = useRF();
  const accent = toneColor(colors, tone);
  return (
    // Stacked, not side by side: beside a button the text got half the width,
    // so a long bank name wrapped the title and the body ran to three lines.
    <View
      className="mx-4 mb-2 rounded-card px-3.5 py-3 gap-2.5"
      style={{ backgroundColor: toneSubtle(colors, tone), borderWidth: 1, borderColor: withAlpha(accent, 0.25) }}
    >
      <View className="gap-0.5">
        <Text className="font-ui-semibold" style={{ color: accent, fontSize: rf(14) }}>{title}</Text>
        <Text className="font-ui text-text-2" style={{ fontSize: rf(13), lineHeight: rf(17) }}>{body}</Text>
      </View>
      {inlineAction && (
        <View className="flex-row">
          <StateButton action={inlineAction} tone={tone} pending={pending} onPress={() => onAction(inlineAction)} compact />
        </View>
      )}
    </View>
  );
}

/**
 * One account: name, kind and balance. Opens its screen (app/account/[id].tsx),
 * where it's renamed and its kind is set; both used to happen on this row's tap.
 */
export function AccountLine({
  account,
  showTopBorder,
  dim,
  baseCurrency,
  caption,
}: {
  account: AccountRow;
  showTopBorder: boolean;
  dim?: boolean;
  baseCurrency?: string;
  /** Replaces the "type · ····mask" line (Other accounts). */
  caption?: string;
}) {
  const router = useRouter();
  const colors = useThemeColors();
  const rf = useRF();
  const foreign = !!baseCurrency && account.currency !== baseCurrency;
  const sub = caption ?? `${accountKind(account)}${account.mask ? ` · ····${account.mask}` : ""}`;
  return (
    <Pressable
      onPress={() => router.push(`/account/${account.id}` as Href)}
      accessibilityRole="button"
      accessibilityHint="Opens this account"
      className="flex-row items-center px-5 py-3 active:bg-surface-2"
      style={[{ minHeight: 56 }, showTopBorder ? { borderTopWidth: 1, borderTopColor: hairline(colors) } : undefined]}
    >
      <View className="flex-1 pr-3 gap-0.5">
        <Text className={`font-ui-medium ${dim ? "text-text-2" : "text-text"}`} style={{ fontSize: rf(15) }} numberOfLines={1}>{account.name}</Text>
        <Text className="text-text-3" style={{ fontFamily: "JetBrainsMono", fontSize: rf(12) }} numberOfLines={1}>{sub}</Text>
      </View>
      <View style={{ flexShrink: 0, alignItems: "flex-end" }}>
        {account.currentBalance == null ? (
          // A missing balance is unknown, not zero -- "$0.00" read as a real
          // (and alarming) figure.
          <>
            <Text className="font-ui text-text-3" style={{ fontSize: rf(15) }}>—</Text>
            <Text className="font-ui-medium text-text-3" style={{ fontSize: rf(12) }}>No balance from bank</Text>
          </>
        ) : (
          // Debts get a minus sign (not red) so a card's balance can't be
          // misread as money held; the rows then agree with the total below.
          <MoneyText cents={isDebt(account) ? -account.currentBalance : account.currentBalance} className={dim ? "text-text-3" : "text-text"} style={{ fontSize: rf(15) }} />
        )}
        {foreign && account.currentBalance != null && <Text className="font-ui-medium text-text-3" style={{ fontSize: rf(12) }}>{account.currency}</Text>}
      </View>
      <ChevronRight size={15} color={colors["text-3"]} strokeWidth={2} style={{ marginLeft: 6 }} />
    </Pressable>
  );
}

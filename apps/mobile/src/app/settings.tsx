import { useStickerShadow } from "@/components/ui/Card";
import { useCallback, useEffect, useState, type ReactNode } from "react";
import { Skeleton, SkeletonList } from "@/components/ui/Skeleton";
import { View, Text, Pressable, Switch, ActivityIndicator, Alert, TextInput } from "react-native";
import { useRouter, type Href } from "expo-router";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import * as LocalAuthentication from "expo-local-authentication";
import { Target, AlertTriangle, Bell, CalendarClock, ChevronRight, Download, KeyRound, Lock, Mail, PiggyBank, ScanFace, Sparkle, SunMoon, Trash2, Wallet } from "lucide-react-native";
import { exportTransactions } from "@/lib/exportData";
import { useAccountProfile, useUpdateAccountProfile, useUpdateRecaps, useUpdateGoalView, useChangePassword, useWipeAccount } from "@/lib/queries/account";
import { useAlertPreferences } from "@/lib/queries/alerts";
import { useIncomeSchedules } from "@/lib/queries/incomeSchedules";
import { useSafeToSpend } from "@/lib/queries/safeToSpend";
import { useApiTokens } from "@/lib/queries/apiTokens";
import { useAccounts } from "@/lib/queries/accounts";
import { useAuth } from "@/lib/AuthContext";
import { setCalmLook, useCalmLook } from "@/lib/look";
import { ApiError, NetworkError } from "@/lib/api";
import { FormSheet, SheetField, SheetInput } from "@/components/ui/FormSheet";
import { SimplePickerSheet } from "@/components/ui/SimplePickerSheet";
import { TallyDialog, DialogError } from "@/components/ui/TallyDialog";
import { Toast } from "@/components/ui/Toast";
import { NotLoaded } from "@/components/ui/NotLoaded";
import { LargeTitle, TitledScroll } from "@/components/ui/LargeTitle";
import { useScreenContentTop } from "@/components/ui/ScreenHeader";
import { IconCircle } from "@/components/ui/IconCircle";
import { useThemeColors } from "@/theme/useThemeColors";
import { type AppearanceMode, applyAppearanceMode, getStoredAppearanceMode, storeAppearanceMode } from "@/theme/appearance";
import { hairline } from "@/theme/colors";
import { useRF } from "@/theme/responsiveFont";
import { APP_VERSION } from "@/lib/version";
import { installExpiration, describeExpiry, formatExpiryFull } from "@/lib/installExpiry";

/** Let a closing sheet finish before presenting another native modal (iOS won't stack on one animating out). */
const SHEET_CLOSE_MS = 350;

function errorMessage(err: unknown, fallback: string): string {
  if (err instanceof NetworkError) return "Couldn't reach Tally. Check your connection and try again.";
  if (err instanceof ApiError && err.message) return err.message;
  return fallback;
}

// ---------------------------------------------------------------------------
// List building blocks: a captioned group of 46pt rows (MOBILE_DESIGN.md §5,
// Settings). A row either changes something in place (switch, segmented
// control) or opens something (chevron).
// ---------------------------------------------------------------------------

function Group({ caption, children }: { caption: string; children: ReactNode }) {
  const rf = useRF();
  return (
    <View className="gap-1.5">
      <Text className="font-ui-semibold text-text-3 px-1" style={{ fontSize: rf(12) }} accessibilityRole="header">
        {caption}
      </Text>
      <View className="bg-surface rounded-[16px] overflow-hidden border-card border-ink">{children}</View>
    </View>
  );
}

function Row({
  icon,
  label,
  value,
  right,
  onPress,
  destructive,
  first,
  busy,
  accessibilityHint,
  valueColor,
}: {
  icon: (color: string) => ReactNode;
  label: string;
  /** Short current value, shown before the chevron. */
  value?: string;
  /** A control in place of value + chevron (switch, segmented control). */
  right?: ReactNode;
  onPress?: () => void;
  destructive?: boolean;
  first?: boolean;
  busy?: boolean;
  accessibilityHint?: string;
  /** Overrides the value's text-3 grey (e.g. warning as a deadline nears). */
  valueColor?: string;
}) {
  const colors = useThemeColors();
  const rf = useRF();
  const tint = destructive ? colors.negative! : colors["text-2"]!;
  const body = (
    <View className="flex-row items-center gap-3 px-3.5" style={[{ minHeight: 48 }, first ? null : { borderTopWidth: 1, borderTopColor: hairline(colors) }]}>
      <IconCircle tone={destructive ? "negative" : undefined}>{icon(tint)}</IconCircle>
      <Text className={destructive ? "font-ui-medium text-negative flex-1" : "font-ui-medium text-text flex-1"} style={{ fontSize: rf(15) }} numberOfLines={1}>
        {label}
      </Text>
      {right ?? (
        <>
          {busy && <ActivityIndicator size="small" color={colors["text-3"]} />}
          {value != null && (
            <Text className="font-ui text-text-3" style={{ fontSize: rf(14), fontVariant: ["tabular-nums"], ...(valueColor ? { color: valueColor } : null) }} numberOfLines={1}>
              {value}
            </Text>
          )}
          {onPress && <ChevronRight size={16} color={colors["text-3"]} strokeWidth={1.75} />}
        </>
      )}
    </View>
  );
  if (!onPress || right) return body;
  return (
    <Pressable onPress={onPress} disabled={busy} accessibilityRole="button" accessibilityLabel={value ? `${label}, ${value}` : label} accessibilityHint={accessibilityHint} className="active:bg-sunken">
      {body}
    </Pressable>
  );
}

// Every Switch sets alignSelf: "center" -- iOS 26's switch otherwise draws
// at the top of a taller row instead of in its middle.
function ThemedSwitch({ value, onValueChange, disabled, label }: { value: boolean; onValueChange: (v: boolean) => void; disabled?: boolean; label: string }) {
  const colors = useThemeColors();
  return (
    <Switch style={{ alignSelf: "center" }}
      value={value}
      onValueChange={onValueChange}
      disabled={disabled}
      accessibilityLabel={label}
      trackColor={{ false: colors["border-strong"], true: colors["brand-fill"] }}
      ios_backgroundColor={colors["border-strong"]}
    />
  );
}

const APPEARANCE_OPTIONS: { mode: AppearanceMode; label: string }[] = [
  { mode: "light", label: "Light" },
  { mode: "dark", label: "Dark" },
  { mode: "system", label: "Auto" },
];

/** Segmented control that fits in a row, with 36pt segments (44pt with the slop) so each is easy to hit (v2.19.5). */
function AppearanceSegments() {
  const rf = useRF();
  const edge = useStickerShadow();
  const [selected, setSelected] = useState<AppearanceMode>("system");

  useEffect(() => {
    getStoredAppearanceMode().then(setSelected);
  }, []);

  async function choose(mode: AppearanceMode) {
    setSelected(mode);
    await storeAppearanceMode(mode);
    applyAppearanceMode(mode);
  }

  return (
    <View className="flex-row rounded-full bg-sunken" style={{ padding: 3, gap: 2 }} accessibilityRole="radiogroup" accessibilityLabel="Appearance">
      {APPEARANCE_OPTIONS.map(({ mode, label }) => {
        const active = selected === mode;
        return (
          <Pressable
            key={mode}
            onPress={() => choose(mode)}
            accessibilityRole="radio"
            accessibilityState={{ selected: active }}
            hitSlop={{ top: 4, bottom: 4 }}
            className={`rounded-full items-center justify-center ${active ? "bg-surface" : "active:opacity-70"}`}
            style={[{ height: 36, minWidth: 56, paddingHorizontal: 12 }, active ? edge : null]}
          >
            <Text className={active ? "font-ui-semibold text-text" : "font-ui-medium text-text-2"} style={{ fontSize: rf(14) }}>
              {label}
            </Text>
          </Pressable>
        );
      })}
    </View>
  );
}

// ---------------------------------------------------------------------------
// Screen
// ---------------------------------------------------------------------------

// A grouped list: profile card, then Preferences, Notifications, Data,
// Account. Nothing expands in place -- edits open a FormSheet, export a
// picker sheet, wipe a TallyDialog. Success is a toast; errors sit inline
// in whatever opened them. Accounts isn't linked here (it's a tab), and
// Sign out stays in the More sheet.
export default function SettingsScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const contentTop = useScreenContentTop();
  const rf = useRF();
  const { data: profile, isLoading, isError, refetch } = useAccountProfile();
  const { data: alertPrefs } = useAlertPreferences();
  const { data: schedules } = useIncomeSchedules();
  // The Income row leads with the paycheque Tally found ("Nov 14"); the
  // count of hand-made schedules only when there isn't one.
  const { data: safe } = useSafeToSpend();
  const paycheque = safe?.paycheque?.confident ? safe.paycheque : null;
  const incomeValue = paycheque
    ? `Next ${new Date(`${paycheque.nextDate}T00:00:00Z`).toLocaleDateString("en-US", { month: "short", day: "numeric", timeZone: "UTC" })}`
    : schedules && schedules.schedules.length > 0
      ? `${schedules.schedules.length} schedule${schedules.schedules.length === 1 ? "" : "s"}`
      : undefined;
  const { data: tokens } = useApiTokens();
  const { data: accounts } = useAccounts();
  const updateRecaps = useUpdateRecaps();
  const updateGoalView = useUpdateGoalView();
  const calm = useCalmLook();
  const { biometricLockEnabled, setBiometricLockEnabled, logout } = useAuth();
  const colors = useThemeColors();
  // iOS sideloaded builds only (null elsewhere): read once per visit.
  const [installExpires] = useState(installExpiration);

  const [recapsEnabled, setRecapsEnabled] = useState(true);
  // Read straight off the profile: the mutation invalidates ["account"], so
  // the switch follows the server rather than keeping its own copy.
  const goalView = profile?.goalView ?? true;
  const [biometricBusy, setBiometricBusy] = useState(false);
  const [sheet, setSheet] = useState<"profile" | "password" | "export" | null>(null);
  const [wipeOpen, setWipeOpen] = useState(false);
  const [exporting, setExporting] = useState(false);
  const [toast, setToastState] = useState<{ message: string; tone: "positive" | "negative" } | null>(null);
  const setToast = useCallback((message: string, tone: "positive" | "negative" = "positive") => setToastState({ message, tone }), []);
  const hideToast = useCallback(() => setToastState(null), []);

  useEffect(() => {
    if (profile) setRecapsEnabled(profile.recapsEnabled);
  }, [profile]);

  async function toggleRecaps(next: boolean) {
    setRecapsEnabled(next);
    try {
      await updateRecaps.mutateAsync(next);
    } catch {
      setRecapsEnabled(!next);
      setToast("Couldn't save that. Try again.", "negative");
    }
  }

  async function toggleBiometric(next: boolean) {
    if (next) {
      const [hasHardware, isEnrolled] = await Promise.all([LocalAuthentication.hasHardwareAsync(), LocalAuthentication.isEnrolledAsync()]);
      if (!hasHardware || !isEnrolled) {
        // Stays a system alert: the fix is in the phone's own settings, outside Tally.
        Alert.alert(
          "Set up Face ID / fingerprint first",
          "Your device doesn't have biometrics (or a passcode) set up yet. Add one in your device's system settings, then try again.",
        );
        return;
      }
    }
    setBiometricBusy(true);
    await setBiometricLockEnabled(next);
    setBiometricBusy(false);
  }

  function runExport(format: "csv" | "json") {
    setSheet(null);
    // The share sheet is a native modal too; wait for the picker to close.
    setTimeout(async () => {
      setExporting(true);
      try {
        await exportTransactions(format);
      } catch (err) {
        console.error(err);
        setToast("Couldn't export. Try again.", "negative");
      } finally {
        setExporting(false);
      }
    }, SHEET_CLOSE_MS);
  }

  if (isLoading || !profile) {
    return (
      <View className="flex-1 bg-canvas" style={{ paddingTop: contentTop }}>
        <View className="px-5 gap-5">
          <LargeTitle title="Settings" />
          {isError ? (
            <NotLoaded onRetry={refetch} />
          ) : (
            <>
              <Skeleton style={{ height: 72, borderRadius: 12 }} />
              <SkeletonList rows={4} avatar={false} />
              <SkeletonList rows={3} avatar={false} />
            </>
          )}
        </View>
      </View>
    );
  }

  const alertsOn = alertPrefs ? Object.values(alertPrefs.channels).filter((c) => c.email).length : null;
  const bankCount = accounts?.institutions.length ?? 0;
  const initial = (profile.name || profile.email).trim().charAt(0).toUpperCase();

  return (
    <View className="flex-1 bg-canvas" style={{ paddingTop: contentTop }}>
      <TitledScroll title="Settings"
        className="flex-1"
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{ paddingHorizontal: 20, gap: 22, paddingBottom: insets.bottom + 32 }}
      >
        <Pressable
          onPress={() => setSheet("profile")}
          accessibilityRole="button"
          accessibilityLabel={`${profile.name || "No name set"}, ${profile.email}. Edit profile`}
          className="flex-row items-center gap-3 bg-surface rounded-[16px] border-card border-ink px-4 py-3.5 active:opacity-90"
        >
          <View className="items-center justify-center rounded-full bg-brand-subtle" style={{ width: 46, height: 46 }}>
            <Text className="font-ui-semibold text-brand" style={{ fontSize: rf(18) }}>{initial}</Text>
          </View>
          <View className="flex-1 gap-0.5">
            <Text className="font-ui-semibold text-text" style={{ fontSize: rf(16) }} numberOfLines={1}>{profile.name || "No name set"}</Text>
            <Text className="font-ui text-text-2" style={{ fontSize: rf(13) }} numberOfLines={1}>{profile.email}</Text>
          </View>
          <Text className="font-ui-semibold text-brand" style={{ fontSize: rf(14) }}>Edit</Text>
        </Pressable>

        <Group caption="Preferences">
          <Row first icon={(c) => <SunMoon size={15} color={c} strokeWidth={2} />} label="Appearance" right={<AppearanceSegments />} />
          <Row
            icon={(c) => <Sparkle size={15} color={c} strokeWidth={2} />}
            label="Try the new look"
            right={<ThemedSwitch value={calm} onValueChange={setCalmLook} label="Try the new look: your goal first, with Spending and Plan tabs" />}
          />
          <Row
            icon={(c) => <Target size={15} color={c} strokeWidth={2} />}
            label="Classic overview"
            right={
              <ThemedSwitch
                value={!goalView}
                onValueChange={(v) => updateGoalView.mutate(!v)}
                disabled={updateGoalView.isPending}
                label="Use the classic Overview and Budgets, without your goal at the center"
              />
            }
          />
          <Row
            icon={(c) => <ScanFace size={15} color={c} strokeWidth={2} />}
            label="Require Face ID to open"
            right={<ThemedSwitch value={biometricLockEnabled} onValueChange={toggleBiometric} disabled={biometricBusy} label="Require Face ID or fingerprint to open Tally" />}
          />
        </Group>

        <Group caption="Notifications">
          <Row
            first
            icon={(c) => <Mail size={15} color={c} strokeWidth={2} />}
            label="Monthly recap email"
            right={<ThemedSwitch value={recapsEnabled} onValueChange={toggleRecaps} label="Monthly recap email" />}
          />
          <Row
            icon={(c) => <Bell size={15} color={c} strokeWidth={2} />}
            label="Alerts"
            value={alertsOn == null ? undefined : alertsOn === 0 ? "Off" : `${alertsOn} on`}
            onPress={() => router.push("/alerts")}
          />
        </Group>

        <Group caption="Data">
          <Row
            first
            icon={(c) => <Wallet size={15} color={c} strokeWidth={2} />}
            label="Income"
            value={incomeValue}
            onPress={() => router.push("/income-schedules")}
          />
          <Row
            icon={(c) => <PiggyBank size={15} color={c} strokeWidth={2} />}
            label="Safe to spend"
            onPress={() => router.push("/safe-to-spend" as Href)}
          />
          <Row
            icon={(c) => <Download size={15} color={c} strokeWidth={2} />}
            label={exporting ? "Exporting…" : "Export transactions"}
            busy={exporting}
            onPress={() => setSheet("export")}
          />
          <Row
            icon={(c) => <KeyRound size={15} color={c} strokeWidth={2} />}
            label="API tokens"
            value={tokens ? String(tokens.keys.length) : undefined}
            onPress={() => router.push("/api-tokens")}
          />
        </Group>

        <Group caption="Account">
          <Row first icon={(c) => <Lock size={15} color={c} strokeWidth={2} />} label="Change password" onPress={() => setSheet("password")} />
          <Row
            icon={(c) => <Trash2 size={15} color={c} strokeWidth={2} />}
            label="Wipe all data"
            destructive
            onPress={() => setWipeOpen(true)}
            accessibilityHint="Opens a confirmation. Nothing is deleted yet."
          />
        </Group>

        {installExpires && <InstallExpiryGroup expires={installExpires} colors={colors} />}

        <Pressable onPress={() => router.push("/changelog")} className="self-center py-1" accessibilityRole="link">
          <Text className="font-mono text-text-3" style={{ fontSize: rf(12) }}>v{APP_VERSION} · Changelog</Text>
        </Pressable>
      </TitledScroll>

      <EditProfileSheet
        visible={sheet === "profile"}
        onClose={() => setSheet(null)}
        profile={profile}
        onSaved={(message) => {
          setSheet(null);
          setToast(message);
        }}
      />
      <PasswordSheet
        visible={sheet === "password"}
        onClose={() => setSheet(null)}
        onSaved={() => {
          // The server ends every session on a password change, this one
          // included -- sign in again with the new one, same as web.
          setSheet(null);
          void logout();
        }}
      />
      <SimplePickerSheet
        visible={sheet === "export"}
        onClose={() => setSheet(null)}
        title="Export transactions"
        items={[
          { id: "csv", label: "CSV", sublabel: "For spreadsheets like Numbers or Excel" },
          { id: "json", label: "JSON", sublabel: "For scripts and other apps" },
        ]}
        selectedId={null}
        onSelect={(id) => runExport(id as "csv" | "json")}
      />
      <WipeDialog
        visible={wipeOpen}
        onClose={() => setWipeOpen(false)}
        bankCount={bankCount}
        onWiped={() => {
          setWipeOpen(false);
          setToast("All data wiped");
        }}
      />

      <Toast message={toast?.message ?? null} tone={toast?.tone} onHidden={hideToast} bottom={insets.bottom + 16} />
    </View>
  );
}

/**
 * When this sideloaded iOS build stops opening (free Apple ID profiles last
 * 7 days). Turns warning two days out, negative on the last day.
 */
function InstallExpiryGroup({ expires, colors }: { expires: Date; colors: ReturnType<typeof useThemeColors> }) {
  const { value, tone } = describeExpiry(expires);
  const valueColor = tone === "ok" ? undefined : tone === "soon" ? colors.warning : colors.negative;
  const when = formatExpiryFull(expires);
  return (
    <Group caption="This install">
      <Row
        first
        icon={(c) => <CalendarClock size={15} color={tone === "ok" ? c : valueColor!} strokeWidth={2} />}
        label="Re-install by"
        value={value}
        valueColor={valueColor}
        onPress={() =>
          // A system alert: the fix (re-installing from Xcode) happens outside Tally.
          Alert.alert(
            tone === "expired" ? "This build has expired" : "Re-install before it expires",
            `This build of Tally is signed for 7 days and stops opening ${tone === "expired" ? "after" : "on"} ${when}. Re-install it from your Mac to get another 7 days. Tally reminds you the day before and 3 hours before.`,
          )
        }
        accessibilityHint="Shows when this build expires"
      />
    </Group>
  );
}

// ---------------------------------------------------------------------------
// Sheets and the wipe dialog
// ---------------------------------------------------------------------------

function EditProfileSheet({
  visible,
  onClose,
  profile,
  onSaved,
}: {
  visible: boolean;
  onClose: () => void;
  profile: { name: string | null; email: string; birthDate: string | null };
  onSaved: (message: string) => void;
}) {
  const updateProfile = useUpdateAccountProfile();
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [birthDate, setBirthDate] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);

  // Fresh values every time it opens.
  useEffect(() => {
    if (!visible) return;
    setName(profile.name ?? "");
    setEmail(profile.email);
    setBirthDate(profile.birthDate ?? "");
    setPassword("");
    setError(null);
  }, [visible, profile]);

  const changed = name !== (profile.name ?? "") || email !== profile.email || birthDate !== (profile.birthDate ?? "");

  async function save() {
    setError(null);
    try {
      const res = await updateProfile.mutateAsync({
        name: name.trim() || undefined,
        email: email.trim(),
        birthDate: birthDate.trim() || null,
        currentPassword: password,
      });
      // A new email only takes effect once that address confirms its link.
      onSaved(res.emailChangePending ? `Check ${email.trim()} to confirm the change` : "Profile saved");
    } catch (err) {
      setError(errorMessage(err, "Couldn't save your profile. Check your current password and try again."));
    }
  }

  return (
    <FormSheet
      visible={visible}
      onClose={onClose}
      title="Edit profile"
      description="Saving needs your current password."
      onSubmit={save}
      submitLabel="Save profile"
      submitting={updateProfile.isPending}
      submitDisabled={!changed || !password}
      error={error}
    >
      <SheetField label="Name">
        <SheetInput value={name} onChangeText={setName} placeholder="Your name" autoComplete="name" textContentType="name" />
      </SheetField>
      <SheetField label="Email">
        <SheetInput value={email} onChangeText={setEmail} keyboardType="email-address" autoCapitalize="none" autoComplete="email" textContentType="emailAddress" />
      </SheetField>
      <SheetField label="Birth date" hint="Optional. Lets the early-retirement planner show the age you'd reach it.">
        <SheetInput value={birthDate} onChangeText={setBirthDate} placeholder="YYYY-MM-DD" keyboardType="numbers-and-punctuation" />
      </SheetField>
      <SheetField label="Current password">
        <SheetInput value={password} onChangeText={setPassword} secureTextEntry autoCapitalize="none" textContentType="password" />
      </SheetField>
    </FormSheet>
  );
}

function PasswordSheet({ visible, onClose, onSaved }: { visible: boolean; onClose: () => void; onSaved: () => void }) {
  const colors = useThemeColors();
  const rf = useRF();
  const changePassword = useChangePassword();
  const [current, setCurrent] = useState("");
  const [next, setNext] = useState("");
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!visible) return;
    setCurrent("");
    setNext("");
    setError(null);
  }, [visible]);

  const tooShort = next.length > 0 && next.length < 8;

  async function save() {
    setError(null);
    try {
      await changePassword.mutateAsync({ currentPassword: current, newPassword: next });
      onSaved();
    } catch (err) {
      setError(errorMessage(err, "Couldn't change your password. Check your current password and try again."));
    }
  }

  return (
    <FormSheet
      visible={visible}
      onClose={onClose}
      title="Change password"
      onSubmit={save}
      submitLabel="Change password"
      submitting={changePassword.isPending}
      submitDisabled={!current || next.length < 8}
      error={error}
    >
      <SheetField label="Current password">
        <SheetInput value={current} onChangeText={setCurrent} secureTextEntry autoCapitalize="none" textContentType="password" />
      </SheetField>
      <View className="gap-1.5">
        <Text className="font-ui-medium text-text-2" style={{ fontSize: rf(13) }}>New password</Text>
        <SheetInput value={next} onChangeText={setNext} secureTextEntry autoCapitalize="none" textContentType="newPassword" />
        {/* Live, replacing the "Password too short" alert that only appeared after tapping Save. */}
        <Text className="font-ui" style={{ fontSize: rf(12), color: tooShort ? colors.negative : colors["text-3"] }}>
          At least 8 characters
        </Text>
      </View>
    </FormSheet>
  );
}

function WipeDialog({ visible, onClose, bankCount, onWiped }: { visible: boolean; onClose: () => void; bankCount: number; onWiped: () => void }) {
  const colors = useThemeColors();
  const rf = useRF();
  const wipeAccount = useWipeAccount();
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!visible) return;
    setPassword("");
    setError(null);
  }, [visible]);

  const banks = bankCount === 0 ? "every bank" : bankCount === 1 ? "your bank" : `all ${bankCount} banks`;

  async function wipe() {
    setError(null);
    try {
      await wipeAccount.mutateAsync({ currentPassword: password });
      onWiped();
    } catch (err) {
      setError(errorMessage(err, "Couldn't wipe your data. Nothing was deleted. Try again."));
    }
  }

  return (
    <TallyDialog
      visible={visible}
      onClose={onClose}
      dismissible={!wipeAccount.isPending}
      tone="negative"
      icon={<AlertTriangle size={20} color={colors.negative} strokeWidth={1.75} />}
      title="Wipe all data?"
      subtitle="This can't be undone"
      actions={[
        { label: "Wipe everything", onPress: wipe, variant: "danger", loading: wipeAccount.isPending, disabled: !password },
        { label: "Cancel", onPress: onClose, variant: "secondary", disabled: wipeAccount.isPending },
      ]}
    >
      <Text className="font-ui text-text-2" style={{ fontSize: rf(14), lineHeight: rf(20) }}>
        Tally disconnects {banks} and deletes every account, transaction, balance and holding stored for them. Your login stays.
      </Text>
      <View className="gap-1.5">
        <Text className="font-ui-medium text-text-2" style={{ fontSize: rf(13) }}>Current password</Text>
        <TextInput
          value={password}
          onChangeText={(v) => {
            setPassword(v);
            setError(null);
          }}
          secureTextEntry
          autoCapitalize="none"
          textContentType="password"
          editable={!wipeAccount.isPending}
          placeholderTextColor={colors["text-3"]}
          accessibilityLabel="Current password"
          className="rounded-control bg-surface-2 px-[14px] font-ui text-text"
          // Fields are outlined in ink (dark mode's dialog and field fills match).
          style={{ height: 46, fontSize: rf(15), borderWidth: 1, borderColor: error ? colors.negative : colors["field-line"] }}
        />
      </View>
      {error && <DialogError icon={<AlertTriangle size={16} color={colors.negative} strokeWidth={1.75} style={{ marginTop: 1 }} />}>{error}</DialogError>}
    </TallyDialog>
  );
}

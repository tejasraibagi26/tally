import { useRef, useState } from "react";
import { View, Text, TextInput, KeyboardAvoidingView, Linking, Pressable, ScrollView, Platform } from "react-native";
import { PillButton } from "@/components/ui/PillButton";
import Svg, { Path } from "react-native-svg";
import { useAuth } from "@/lib/AuthContext";
import { API_URL, ApiError, NetworkError } from "@/lib/api";
import { useRF } from "@/theme/responsiveFont";
import { useThemeColors } from "@/theme/useThemeColors";
import { SheetError } from "@/components/ui/FormSheet";

// MOBILE_DESIGN.md §5.1 -- centered form, filled (borderless) inputs, full
// pill primary button, no sign-up flow (single-user personal app).
function TallyMark({ color }: { color: string }) {
  return (
    <Svg width={36} height={36} viewBox="0 0 34 34" fill="none">
      <Path d="M6 6V28" stroke={color} strokeWidth={2.25} strokeLinecap="round" />
      <Path d="M12.7 6V28" stroke={color} strokeWidth={2.25} strokeLinecap="round" />
      <Path d="M19.4 6V28" stroke={color} strokeWidth={2.25} strokeLinecap="round" />
      <Path d="M26.1 6V28" stroke={color} strokeWidth={2.25} strokeLinecap="round" />
      <Path d="M3.5 22L28.5 12" stroke={color} strokeWidth={2.25} strokeLinecap="round" />
    </Svg>
  );
}

export default function LoginScreen() {
  const colors = useThemeColors();
  const rf = useRF();
  const { login } = useAuth();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [show, setShow] = useState(false);
  const passwordRef = useRef<TextInput>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleLogin() {
    if (!email || !password || loading) return;
    setError(null);
    setLoading(true);
    try {
      await login(email.trim(), password);
    } catch (err) {
      if (err instanceof ApiError || err instanceof NetworkError) {
        setError(err.message);
      } else {
        setError("Something went wrong. Try again.");
      }
    } finally {
      setLoading(false);
    }
  }

  return (
    <KeyboardAvoidingView behavior={Platform.OS === "ios" ? "padding" : "height"} className="flex-1 bg-canvas">
      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{ flexGrow: 1, justifyContent: "center", paddingHorizontal: 32 }}
        keyboardShouldPersistTaps="handled"
      >
        <View className="items-center gap-3 mb-16">
          <TallyMark color={colors.brand} />
          <Text className="font-display text-text" style={{ fontSize: rf(32) }}>Tally</Text>
        </View>

        <View className="gap-3.5">
          <TextInput
            value={email}
            onChangeText={setEmail}
            placeholder="Email"
            placeholderTextColor={colors["text-3"]}
            autoCapitalize="none"
            autoCorrect={false}
            keyboardType="email-address"
            textContentType="username"
            autoComplete="email"
            accessibilityLabel="Email"
            returnKeyType="next"
            submitBehavior="submit"
            onSubmitEditing={() => passwordRef.current?.focus()}
            className="h-14 rounded-control bg-surface-2 px-[18px] font-ui text-text border-field border-field-line"
            style={{ fontSize: rf(15.5) }}
          />
          <View className="justify-center">
          <TextInput
            ref={passwordRef}
            value={password}
            onChangeText={setPassword}
            placeholder="Password"
            placeholderTextColor={colors["text-3"]}
            secureTextEntry={!show}
            textContentType="password"
            autoComplete="current-password"
            autoCapitalize="none"
            autoCorrect={false}
            accessibilityLabel="Password"
            returnKeyType="go"
            onSubmitEditing={handleLogin}
            className="h-14 rounded-control bg-surface-2 px-[18px] font-ui text-text border-field border-field-line"
            style={{ fontSize: rf(15.5), paddingRight: 72 }}
          />
          <Pressable
            onPress={() => setShow((v) => !v)}
            accessibilityRole="button"
            accessibilityLabel={show ? "Hide password" : "Show password"}
            className="absolute right-1 h-12 px-4 justify-center active:opacity-70"
          >
            <Text className="font-ui-semibold text-brand" style={{ fontSize: rf(14) }}>{show ? "Hide" : "Show"}</Text>
          </Pressable>
          </View>

          {error && <SheetError>{error}</SheetError>}

          <PillButton label="Log in" onPress={handleLogin} loading={loading} disabled={!email || !password} className="mt-2" />
          <Pressable onPress={() => void Linking.openURL(`${API_URL}/reset-password`)} accessibilityRole="link" className="self-center px-4 justify-center active:opacity-70" style={{ minHeight: 44 }}>
            <Text className="font-ui-semibold text-brand" style={{ fontSize: rf(14) }}>Forgot your password?</Text>
          </Pressable>
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

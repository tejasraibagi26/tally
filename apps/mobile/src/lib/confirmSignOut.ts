import { Alert } from "react-native";

/** Signing out clears the saved copy of everything, so it asks first, from More and from the lock screen. */
export function confirmSignOut(logout: () => Promise<void>): void {
  Alert.alert("Sign out of Tally?", "You'll need your email and password to get back in. The copy saved on this phone is removed.", [
    { text: "Cancel", style: "cancel" },
    { text: "Sign out", style: "destructive", onPress: () => void logout() },
  ]);
}

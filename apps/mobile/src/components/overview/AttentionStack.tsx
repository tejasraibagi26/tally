import type { ReactNode } from "react";
import Animated, { FadeIn, FadeOut, LinearTransition } from "react-native-reanimated";
import type { Institution } from "@/lib/queries/accounts";
import { NeedsYouCard, useNeedsYouItems } from "@/components/overview/NeedsYouCard";
import { ReviewCard } from "@/components/overview/ReviewCard";

// Fades in and out over 200ms instead of popping; Reanimated skips it when the OS reduce-motion setting is on.
function Fading({ children }: { children: ReactNode }) {
  return (
    <Animated.View entering={FadeIn.duration(200)} exiting={FadeOut.duration(200)} layout={LinearTransition.duration(200)}>
      {children}
    </Animated.View>
  );
}

/**
 * Banks that need a tap, first on Overview: while one isn't syncing, every
 * figure under it may be out of date. Nothing when all is well.
 */
export function BankAlerts({ institutions }: { institutions: Institution[] }) {
  const items = useNeedsYouItems(institutions);
  if (items.length === 0) return null;
  return (
    <Fading>
      <NeedsYouCard items={items} />
    </Fading>
  );
}

/** This month's review backlog (the count behind the Transactions tab's "To review" chip). */
export function ReviewPrompt({ unreviewed }: { unreviewed: number }) {
  if (unreviewed <= 0) return null;
  return (
    <Fading>
      <ReviewCard count={unreviewed} />
    </Fading>
  );
}

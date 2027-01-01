import { useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { AppState, Modal, Pressable, StyleSheet, Text, View, useWindowDimensions, type StyleProp, type TextStyle, type ViewStyle } from "react-native";
import Animated, { Easing, cancelAnimation, useAnimatedProps, useAnimatedStyle, useReducedMotion, useSharedValue, withDelay, withTiming } from "react-native-reanimated";
import { StatusBar } from "expo-status-bar";
import Svg, { Line, Path } from "react-native-svg";
import { Pause, Play, X } from "lucide-react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { formatCents, formatPercent } from "@tally/core/money";
import { tallyGroups } from "@tally/core/popView";
import type { YearReview } from "@tally/core/yearReview";
import { storyText, yearStory, yearStoryRecap, type StoryPart, type StorySlide } from "@tally/core/yearStory";
import { usePrivacy } from "@/lib/PrivacyContext";
import { useStoryTheme, type Ground } from "@/components/year/storyTheme";
import { STROKES as TALLY_MARK } from "@/components/overview/DrawnTally";

/**
 * Mobile's year story (web components/year/YearStory.tsx): the same screens
 * and words from @tally/core/yearStory, full screen. Tap the sides to move,
 * hold to pause; with reduced motion it never moves on its own.
 */

const SCREEN_MS = 6500;
const HOLD_MS = 220;

const MONTHS = ["J", "F", "M", "A", "M", "J", "J", "A", "S", "O", "N", "D"];
const OUT = Easing.bezier(0.2, 0.8, 0.2, 1);
const MAX_FONT = 1.15;

export function YearStory({ review, visible, onClose }: { review: YearReview; visible: boolean; onClose: () => void }) {
  return (
    <Modal visible={visible} animationType="fade" onRequestClose={onClose} statusBarTranslucent navigationBarTranslucent>
      {visible && <Player review={review} onClose={onClose} />}
    </Modal>
  );
}

function Player({ review, onClose }: { review: YearReview; onClose: () => void }) {
  const slides = useMemo(() => yearStory(review), [review]);
  const insets = useSafeAreaInsets();
  const { width: w, height: h } = useWindowDimensions();
  const still = useReducedMotion();
  const { hidden } = usePrivacy();
  const [i, setI] = useState(0);
  const [paused, setPaused] = useState(false);
  const [held, setHeld] = useState(false);
  const progress = useSharedValue(0);
  const pressedAt = useRef(0);
  const elapsed = useRef(0);

  const slide = slides[i]!;
  const theme = useStoryTheme();
  const g = theme.grounds[slide.ground];
  const last = i === slides.length - 1;
  const running = !paused && !held && !last && !still;

  const go = (by: number) => setI((n) => Math.min(slides.length - 1, Math.max(0, n + by)));

  useEffect(() => {
    elapsed.current = 0;
    progress.value = last || still ? 1 : 0;
  }, [i, last, still, progress]);
  // Declared after the reset, so a new screen starts from 0 and a resumed one
  // from where it stopped. Timed here rather than read back from `progress`:
  // right after a reset the shared value still reads as the last screen's 1.
  useEffect(() => {
    if (!running) return;
    const startedAt = Date.now();
    const left = Math.max(0, SCREEN_MS - elapsed.current);
    progress.value = withTiming(1, { duration: left, easing: Easing.linear });
    const timer = setTimeout(() => setI((n) => Math.min(slides.length - 1, n + 1)), left);
    return () => {
      clearTimeout(timer);
      cancelAnimation(progress);
      elapsed.current += Date.now() - startedAt;
    };
  }, [i, running, progress, slides.length]);

  useEffect(() => {
    const sub = AppState.addEventListener("change", (s) => s !== "active" && setPaused(true));
    return () => sub.remove();
  }, []);

  const tap = (by: number) => ({
    onPressIn: () => {
      pressedAt.current = Date.now();
      setHeld(true);
    },
    onPressOut: () => setHeld(false),
    onPress: () => {
      if (Date.now() - pressedAt.current <= HOLD_MS) go(by);
    },
  });

  const top = insets.top + 10;
  const pad = w * 0.07;
  const big = storyText(slide.big);

  return (
    <View style={{ flex: 1, backgroundColor: g.bg }} accessibilityViewIsModal>
      <StatusBar style={g.bar} />

      <View key={slide.key} style={StyleSheet.absoluteFill}>
        {slide.key === "end" ? null : <Art slide={slide} review={review} g={g} bands={theme.bands} w={w} h={h} />}
        <View
          style={{ position: "absolute", top: top + 66, left: pad, right: pad }}
          accessible
          accessibilityRole="header"
          accessibilityLabel={[slide.lead, slide.big, slide.note].map((p) => storyText(p, hidden)).join(" ")}
        >
          {slide.lead.length > 0 && (
            <Rise>
              <Words parts={slide.lead} style={{ fontFamily: "Figtree_SemiBold", fontSize: 19, color: g.soft }} />
            </Rise>
          )}
          <Rise delay={90}>
            <Words
              parts={slide.big}
              numberOfLines={big.includes(" ") ? 3 : 1}
              style={{ fontFamily: theme.big, color: g.fg, marginTop: 4, ...bigType(big, w) }}
            />
          </Rise>
          {slide.note.length > 0 && (
            <Rise delay={220}>
              <Words parts={slide.note} style={{ fontFamily: "Figtree", fontSize: 19, lineHeight: 26, color: g.soft, marginTop: 12 }} />
            </Rise>
          )}
        </View>
        {slide.key === "end" && <End review={review} g={g} figure={theme.figure} pad={pad} bottom={insets.bottom + 20} onClose={onClose} onAgain={() => setI(0)} />}
      </View>

      <Pressable {...tap(-1)} style={{ position: "absolute", top: 0, bottom: last ? h * 0.72 : 0, left: 0, width: "30%" }} accessibilityRole="button" accessibilityLabel="Previous" disabled={i === 0} />
      {!last && <Pressable {...tap(1)} style={{ position: "absolute", top: 0, bottom: 0, right: 0, width: "70%" }} accessibilityRole="button" accessibilityLabel="Next" />}

      <View style={{ position: "absolute", top, left: 16, right: 16, flexDirection: "row", gap: 4 }} pointerEvents="none">
        {slides.map((s, n) => (
          <View key={s.key} style={{ flex: 1, height: 3, borderRadius: 3, overflow: "hidden" }}>
            <View style={[StyleSheet.absoluteFill, { backgroundColor: g.fg, opacity: 0.28 }]} />
            {n < i ? <View style={{ flex: 1, backgroundColor: g.fg }} /> : n === i ? <Bar progress={progress} color={g.fg} /> : null}
          </View>
        ))}
      </View>
      <View style={{ position: "absolute", top: top + 8, right: 6, flexDirection: "row" }}>
        {!last && !still && (
          <Tool label={paused ? "Play" : "Pause"} onPress={() => setPaused((p) => !p)}>
            {paused ? <Play size={20} color={g.fg} strokeWidth={2} /> : <Pause size={20} color={g.fg} strokeWidth={2} />}
          </Tool>
        )}
        <Tool label="Close" onPress={onClose}>
          <X size={23} color={g.fg} strokeWidth={2} />
        </Tool>
      </View>
    </View>
  );
}

/** As large as its longest word allows, so nothing breaks mid-word. */
function bigType(text: string, w: number): TextStyle {
  const longest = Math.max(...text.split(" ").map((x) => x.length));
  const fontSize = Math.round(w * Math.min(text.length > 14 ? 0.15 : 0.21, 1.45 / longest));
  return { fontSize, lineHeight: Math.round(fontSize * 1.04), letterSpacing: -fontSize * 0.04 };
}

function Words({ parts, style, numberOfLines }: { parts: StoryPart[]; style: StyleProp<TextStyle>; numberOfLines?: number }) {
  const { hidden } = usePrivacy();
  const text = parts.map((p) => (typeof p === "string" ? p : p.private && hidden ? "••••••" : formatCents(p.cents, { signed: p.signed }))).join("");
  return (
    <Text style={style} numberOfLines={numberOfLines} adjustsFontSizeToFit={numberOfLines != null} maxFontSizeMultiplier={numberOfLines != null ? 1 : MAX_FONT}>
      {text}
    </Text>
  );
}

function Tool({ label, onPress, children }: { label: string; onPress: () => void; children: ReactNode }) {
  return (
    <Pressable onPress={onPress} accessibilityRole="button" accessibilityLabel={label} style={{ width: 44, height: 44, alignItems: "center", justifyContent: "center" }}>
      {children}
    </Pressable>
  );
}

function Bar({ progress, color }: { progress: { value: number }; color: string }) {
  const style = useAnimatedStyle(() => ({ width: `${progress.value * 100}%` }));
  return <Animated.View style={[{ height: "100%", backgroundColor: color }, style]} />;
}

/** 0 to 1 once, after `delay`; straight to 1 with reduced motion. */
function useEnter(delay: number, duration: number) {
  const still = useReducedMotion();
  const v = useSharedValue(still ? 1 : 0);
  useEffect(() => {
    if (!still) v.value = withDelay(delay, withTiming(1, { duration, easing: OUT }));
  }, [delay, duration, still, v]);
  return v;
}

function Rise({ delay = 0, children, style }: { delay?: number; children: ReactNode; style?: StyleProp<ViewStyle> }) {
  const v = useEnter(delay, 520);
  const a = useAnimatedStyle(() => ({ opacity: v.value, transform: [{ translateY: (1 - v.value) * 24 }] }));
  return <Animated.View style={[a, style]}>{children}</Animated.View>;
}

/** Grows up from its bottom edge. */
function Grow({ delay = 0, duration = 560, style, children }: { delay?: number; duration?: number; style?: StyleProp<ViewStyle>; children?: ReactNode }) {
  const v = useEnter(delay, duration);
  const a = useAnimatedStyle(() => ({ transform: [{ scaleY: v.value }] }));
  return <Animated.View style={[{ transformOrigin: "bottom" }, style, a]}>{children}</Animated.View>;
}

/** Uncovered from the left. */
function Wipe({ delay = 0, duration = 460, width, style, children }: { delay?: number; duration?: number; width: number; style?: StyleProp<ViewStyle>; children: ReactNode }) {
  const v = useEnter(delay, duration);
  const a = useAnimatedStyle(() => ({ width: v.value * width }));
  return (
    <Animated.View style={[{ overflow: "hidden" }, style, a]}>
      <View style={{ width, flex: 1 }}>{children}</View>
    </Animated.View>
  );
}

const AnimatedLine = Animated.createAnimatedComponent(Line);
const MARK_LEN = 18.1;

function Stroke({ n, color }: { n: number; color: string }) {
  const v = useEnter(350 + n * 190, 340);
  const props = useAnimatedProps(() => ({ strokeDashoffset: (1 - v.value) * MARK_LEN, strokeOpacity: v.value > 0.01 ? 1 : 0 }));
  return <AnimatedLine {...TALLY_MARK[n]!} stroke={color} strokeWidth={1.9} strokeLinecap="round" strokeDasharray={[MARK_LEN, MARK_LEN]} animatedProps={props} />;
}

function Art({ slide, review: r, g, bands, w, h }: { slide: StorySlide; review: YearReview; g: Ground; bands: [string, string][]; w: number; h: number }) {
  const pad = w * 0.07;
  const label: TextStyle = { fontFamily: "Figtree_SemiBold", fontSize: 17 };
  const base: ViewStyle = { position: "absolute", left: 0, right: 0, bottom: 0 };
  const box = { pointerEvents: "none" as const, accessibilityElementsHidden: true, importantForAccessibility: "no-hide-descendants" as const };

  switch (slide.key) {
    case "cover":
      return (
        <View {...box} style={[base, { left: pad, bottom: h * 0.08 }]}>
          <Svg width={w * 0.86} height={(w * 0.86 * 16) / 17} viewBox="3.4 4 17 16">
            {TALLY_MARK.map((_, n) => <Stroke key={n} n={n} color={n === 4 ? g.accent : g.fg} />)}
          </Svg>
        </View>
      );

    case "months": {
      const max = Math.max(1, ...r.months.map((m) => m.spend));
      const height = h * 0.5;
      return (
        <View {...box} style={[base, { height, flexDirection: "row", alignItems: "flex-end", gap: 3 }]}>
          {MONTHS.map((letter, n) => {
            const m = r.months.find((x) => Number(x.month.slice(5, 7)) === n + 1);
            const top = m != null && m.month === r.biggestMonth?.month;
            return (
              <View key={n} style={{ flex: 1, height, justifyContent: "flex-end" }}>
                <Grow delay={200 + n * 45} style={{ height: ((m?.spend ?? 0) / max) * height, backgroundColor: top ? g.accent : g.deep, borderTopLeftRadius: 5, borderTopRightRadius: 5 }} />
                <Text maxFontSizeMultiplier={1} style={[label, { position: "absolute", bottom: h * 0.045, width: "100%", textAlign: "center", fontSize: 13, color: top ? g.onAccent : g.fg }]}>{letter}</Text>
              </View>
            );
          })}
        </View>
      );
    }

    case "categories": {
      const rest = 1 - r.topCategories.reduce((s, c) => s + c.share, 0);
      const rows = [...r.topCategories.map((c) => ({ label: c.label, share: c.share })), ...(rest > 0.005 ? [{ label: "Everything else", share: rest }] : [])];
      return (
        <View {...box} style={[base, { height: h * 0.54 }]}>
          {rows.map((c, n) => {
            const [bg, fg] = bands[n]!;
            return (
              <Wipe key={c.label} width={w} delay={200 + n * 80} style={{ flexGrow: c.share, flexBasis: 0, minHeight: h * 0.054 }}>
                <View style={{ flex: 1, flexDirection: "row", alignItems: "center", gap: 12, paddingHorizontal: pad, backgroundColor: bg }}>
                  <Text maxFontSizeMultiplier={1.1} numberOfLines={1} style={[label, { flex: 1, color: fg }]}>{c.label}</Text>
                  <Text maxFontSizeMultiplier={1.1} style={[label, { color: fg }]}>{formatPercent(c.share)}</Text>
                </View>
              </Wipe>
            );
          })}
        </View>
      );
    }

    case "visits": {
      const { full, rest } = tallyGroups(Math.min(r.mostVisited?.count ?? 0, 300));
      const groups = [...Array.from({ length: full }, () => 5), ...(rest ? [rest] : [])];
      const gap = w * 0.026;
      const room = h * 0.46;
      let cols = 4;
      const size = (c: number) => (w - pad * 2 - gap * (c - 1)) / c;
      while (Math.ceil(groups.length / cols) * (size(cols) * (16 / 17) + gap) > room) cols++;
      const s = size(cols);
      return (
        <View {...box} style={[base, { left: pad, right: pad - 1, bottom: h * 0.055, flexDirection: "row", flexWrap: "wrap", gap }]}>
          {groups.map((n, k) => (
            <Rise key={k} delay={300 + (k / groups.length) * 1900}>
              <Svg width={Math.floor(s * 100) / 100} height={(s * 16) / 17} viewBox="3.4 4 17 16">
                {TALLY_MARK.slice(0, n).map((l, x) => <Line key={x} {...l} stroke={x === 4 ? g.accent : g.fg} strokeWidth={1.9} strokeLinecap="round" />)}
              </Svg>
            </Rise>
          ))}
        </View>
      );
    }

    case "kept": {
      const over = r.saved < 0;
      const part = over ? -r.saved / Math.max(1, r.spend) : r.saved / Math.max(1, r.income);
      const row: ViewStyle = { flexBasis: 0, minHeight: h * 0.07, paddingHorizontal: pad, paddingVertical: 14 };
      return (
        <View {...box} style={[base, { height: h * 0.52 }]}>
          <Grow delay={180} duration={620} style={{ flex: 1 }}>
            <View style={[row, { flexGrow: 1 - part, backgroundColor: g.deep }]}><Text maxFontSizeMultiplier={1.1} style={[label, { color: g.fg }]}>{over ? "Came in" : "Spent"}</Text></View>
            <View style={[row, { flexGrow: part, backgroundColor: g.accent }]}><Text maxFontSizeMultiplier={1.1} style={[label, { color: g.onAccent }]}>{over ? "Over" : "Kept"}</Text></View>
          </Grow>
        </View>
      );
    }

    case "networth": {
      const v = r.netWorthLine;
      if (!v || v.length < 3) return null;
      const [min, max] = [Math.min(...v), Math.max(...v)];
      const height = h * 0.5;
      const path = v.map((n, k) => `${k ? "L" : "M"}${((k / (v.length - 1)) * w).toFixed(1)} ${(height * (0.84 - ((n - min) / Math.max(1, max - min)) * 0.8)).toFixed(1)}`).join("");
      return (
        <View {...box} style={[base, { height }]}>
          <Wipe width={w} delay={200} duration={1100} style={{ flex: 1 }}>
            <Svg width={w} height={height}><Path d={`${path}L${w} ${height}L0 ${height}Z`} fill={g.accent} /></Svg>
          </Wipe>
        </View>
      );
    }

    case "goal": {
      if (!r.goal) return null;
      const reached = r.goal.net >= r.goal.target;
      const fill = reached ? 0.92 : Math.max(0.03, r.goal.progress * 0.8);
      const ink = reached ? g.onAccent : g.fg;
      return (
        <View {...box} style={[base, { height: h * 0.54, justifyContent: "flex-end" }]}>
          <Grow delay={250} duration={1100} style={{ height: h * 0.54 * fill, backgroundColor: g.accent }} />
          <View style={{ position: "absolute", left: 0, right: 0, bottom: "80%", height: 3, backgroundColor: ink }} />
          <Text maxFontSizeMultiplier={1.1} style={[label, { position: "absolute", right: pad, color: ink }, reached ? { top: "22%" } : { bottom: "82%" }]}>Goal</Text>
        </View>
      );
    }

    default:
      return null;
  }
}

function End({ review, g, figure, pad, bottom, onClose, onAgain }: { review: YearReview; g: Ground; figure: string; pad: number; bottom: number; onClose: () => void; onAgain: () => void }) {
  return (
    <Rise delay={200} style={{ position: "absolute", left: pad, right: pad, bottom, zIndex: 2 }}>
      {yearStoryRecap(review).map((x) => (
        <View key={x.label} accessible style={{ paddingVertical: 12, borderTopWidth: 1, borderTopColor: g.deep }}>
          <Text maxFontSizeMultiplier={MAX_FONT} style={{ fontFamily: "Figtree", fontSize: 15, color: g.soft }}>{x.label}</Text>
          <Words parts={[x.value]} numberOfLines={1} style={{ fontFamily: figure, fontSize: 28, lineHeight: 34, letterSpacing: -0.8, color: g.fg }} />
        </View>
      ))}
      <Pressable onPress={onClose} accessibilityRole="button" className="active:opacity-90" style={{ height: 52, borderRadius: 26, marginTop: 20, alignItems: "center", justifyContent: "center", backgroundColor: g.accent }}>
        <Text maxFontSizeMultiplier={MAX_FONT} style={{ fontFamily: "Figtree_Bold", fontSize: 16, color: g.onAccent }}>See the full year</Text>
      </Pressable>
      <Pressable onPress={onAgain} accessibilityRole="button" className="active:opacity-70" style={{ height: 48, alignItems: "center", justifyContent: "center" }}>
        <Text maxFontSizeMultiplier={MAX_FONT} style={{ fontFamily: "Figtree_SemiBold", fontSize: 15, color: g.fg }}>Play it again</Text>
      </Pressable>
    </Rise>
  );
}

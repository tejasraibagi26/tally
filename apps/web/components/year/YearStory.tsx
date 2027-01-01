"use client";

import { useCallback, useEffect, useMemo, useRef, useState, type CSSProperties } from "react";
import { createPortal } from "react-dom";
import { ChevronLeft, ChevronRight, Pause, Play, X } from "lucide-react";
import type { YearReview } from "@tally/core/yearReview";
import { storyText, yearStory, yearStoryKey, yearStoryRecap, type StoryPart } from "@tally/core/yearStory";
import { formatCents } from "@tally/core/money";
import { Button } from "@/components/ui/Button";
import { StoryArt } from "./StoryArt";
import "./yearStory.css";

/** How long a screen stays before the next one. */
const SCREEN_MS = 6500;
/** A press longer than this is holding to read, not a tap to move on. */
const HOLD_MS = 220;

function Parts({ parts }: { parts: StoryPart[] }) {
  return (
    <>
      {parts.map((p, i) =>
        typeof p === "string" ? (
          p
        ) : (
          <span key={i} className={p.private ? "money money-fit" : undefined}>
            <span>{formatCents(p.cents, { signed: p.signed })}</span>
          </span>
        ),
      )}
    </>
  );
}

/** Font size for the answer, in % of the stage's width, so its longest word fills the line without wrapping mid-word. */
function bigSize(text: string): number {
  const longest = Math.max(...text.split(" ").map((w) => w.length));
  return Math.min(text.length > 14 ? 15 : 21, 150 / longest);
}

/**
 * The year as a story (@tally/core/yearStory), full screen. Plays by itself the
 * first time this year's review is opened (`autoPlay`), then from the button
 * this renders. Tap the sides to move, hold to pause; with reduced motion it
 * never moves on its own.
 */
export function YearStory({ review, autoPlay }: { review: YearReview; autoPlay: boolean }) {
  const slides = useMemo(() => yearStory(review), [review]);
  const [open, setOpen] = useState(false);
  const unseen = useRef(autoPlay);

  useEffect(() => {
    if (autoPlay && slides.length > 0) setOpen(true);
  }, [autoPlay, slides.length]);

  const close = useCallback(() => {
    setOpen(false);
    if (!unseen.current) return;
    unseen.current = false;
    fetch("/api/announcements/seen", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ key: yearStoryKey(review.year) }) }).catch(() => {});
  }, [review.year]);

  if (slides.length === 0) return null;
  return (
    <>
      <Button variant="secondary" onClick={() => setOpen(true)}>
        <Play size={15} strokeWidth={2} aria-hidden="true" />
        Play the story
      </Button>
      {open && createPortal(<Player review={review} onClose={close} />, document.body)}
    </>
  );
}

function Player({ review, onClose }: { review: YearReview; onClose: () => void }) {
  const slides = useMemo(() => yearStory(review), [review]);
  const [i, setI] = useState(0);
  const [paused, setPaused] = useState(false);
  const [held, setHeld] = useState(false);
  const [still, setStill] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  const press = useRef(0);
  const slide = slides[i]!;
  const last = i === slides.length - 1;

  const go = useCallback((by: number) => setI((n) => Math.min(slides.length - 1, Math.max(0, n + by))), [slides.length]);

  useEffect(() => {
    const before = document.activeElement as HTMLElement | null;
    ref.current?.focus();
    setStill(window.matchMedia("(prefers-reduced-motion: reduce)").matches);
    const hidden = () => document.hidden && setPaused(true);
    document.addEventListener("visibilitychange", hidden);
    return () => {
      document.removeEventListener("visibilitychange", hidden);
      before?.focus();
    };
  }, []);

  useEffect(() => {
    function key(e: KeyboardEvent) {
      if (e.key === "Escape") onClose();
      else if (e.key === "ArrowRight") go(1);
      else if (e.key === "ArrowLeft") go(-1);
      else if (e.key === " " && !(document.activeElement instanceof HTMLButtonElement)) {
        e.preventDefault();
        setPaused((p) => !p);
      } else if (e.key === "Tab" && ref.current) {
        const stops = [...ref.current.querySelectorAll<HTMLElement>("button:not(:disabled)")].filter((b) => b.offsetParent !== null);
        const [first, end] = [stops[0], stops.at(-1)];
        const outside = !stops.includes(document.activeElement as HTMLElement);
        if (e.shiftKey && (outside || document.activeElement === first)) {
          e.preventDefault();
          end?.focus();
        } else if (!e.shiftKey && (outside || document.activeElement === end)) {
          e.preventDefault();
          first?.focus();
        }
      }
    }
    document.addEventListener("keydown", key);
    return () => document.removeEventListener("keydown", key);
  }, [go, onClose]);

  const tap = (by: number) => ({
    onPointerDown: () => {
      press.current = Date.now();
      setHeld(true);
    },
    onPointerUp: () => setHeld(false),
    onPointerLeave: () => setHeld(false),
    onPointerCancel: () => setHeld(false),
    onClick: (e: React.MouseEvent) => {
      // detail 0 is the keyboard: never a hold.
      if (e.detail > 0 && Date.now() - press.current > HOLD_MS) return;
      go(by);
    },
  });

  const big = storyText(slide.big);

  return (
    <div ref={ref} role="dialog" aria-modal="true" aria-label={`Your ${review.year} in review`} tabIndex={-1} className="ys">
      <button type="button" className="ys-side" onClick={() => go(-1)} disabled={i === 0} aria-label="Previous">
        <ChevronLeft size={24} aria-hidden="true" />
      </button>
      <div className="ys-stage" data-ground={slide.ground} data-paused={paused || held || undefined}>
        <div className="ys-bars" aria-hidden="true">
          {slides.map((s, n) => (
            <span key={s.key}>
              <i
                key={n === i ? `on-${i}` : "off"}
                data-state={n < i || (n === i && (still || last)) ? "done" : n === i ? "on" : "next"}
                style={{ "--ms": `${SCREEN_MS}ms` } as CSSProperties}
                onAnimationEnd={n === i ? () => go(1) : undefined}
              />
            </span>
          ))}
        </div>
        <div className="ys-tools">
          {!last && !still && (
            <button type="button" onClick={() => setPaused((p) => !p)} aria-label={paused ? "Play" : "Pause"}>
              {paused ? <Play size={20} aria-hidden="true" /> : <Pause size={20} aria-hidden="true" />}
            </button>
          )}
          <button type="button" onClick={onClose} aria-label="Close">
            <X size={22} aria-hidden="true" />
          </button>
        </div>

        <div key={slide.key} className="ys-slide" data-key={slide.key}>
          <div className="ys-text" aria-hidden="true">
            {slide.lead.length > 0 && <p className="ys-lead"><Parts parts={slide.lead} /></p>}
            <p className="ys-big" style={{ "--big": `${bigSize(big)}cqw` } as CSSProperties}><Parts parts={slide.big} /></p>
            {slide.note.length > 0 && <p className="ys-note"><Parts parts={slide.note} /></p>}
          </div>
          {slide.key === "end" ? (
            <div className="ys-end">
              <dl>
                {yearStoryRecap(review).map((x) => (
                  <div key={x.label}>
                    <dt>{x.label}</dt>
                    <dd><Parts parts={[x.value]} /></dd>
                  </div>
                ))}
              </dl>
              <button type="button" className="ys-primary" onClick={onClose}>See the full year</button>
              <button type="button" className="ys-again" onClick={() => setI(0)}>Play it again</button>
            </div>
          ) : (
            <StoryArt slide={slide.key} review={review} />
          )}
        </div>

        <button type="button" className="ys-tap prev" tabIndex={-1} aria-hidden="true" {...tap(-1)} />
        {!last && <button type="button" className="ys-tap next" tabIndex={-1} aria-hidden="true" {...tap(1)} />}
        <p className="sr-only" aria-live="polite">
          {/* Amounts stay hidden here too when they're hidden on screen. */}
          <span className="when-amounts-shown">{[slide.lead, slide.big, slide.note].map((p) => storyText(p)).join(" ")}</span>
          <span className="when-amounts-hidden">{[slide.lead, slide.big, slide.note].map((p) => storyText(p, true)).join(" ")}</span>
        </p>
      </div>
      <button type="button" className="ys-side" onClick={() => go(1)} disabled={last} aria-label="Next">
        <ChevronRight size={24} aria-hidden="true" />
      </button>
    </div>
  );
}

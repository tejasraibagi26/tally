import { cn } from "@/lib/cn";
import { ThemedShot } from "@/components/marketing/ThemedShot";
import overviewDesktopLight from "./shots/overview-desktop-light.webp";
import overviewDesktopDark from "./shots/overview-desktop-dark.webp";
import appLight from "./shots/app-overview-light.webp";
import appDark from "./shots/app-overview-dark.webp";

/**
 * The homepage hero: the real app, captured from the seeded demo account
 * (npm run seed:demo) with the demo banner hidden -- never a real user's
 * data. Overview in both themes: the website at 1280x800 in the window, and
 * the iOS app (iPhone 17 Pro simulator) in the phone, not the website at
 * phone width. Take both on the same day so their figures agree, and again
 * when either Overview changes shape.
 */
function Phone({ children, className }: { children: React.ReactNode; className?: string }) {
  return (
    <div className={cn("overflow-hidden rounded-[30px] border-[5px] border-[#1D1B2F] bg-canvas shadow-overlay", className)}>
      {children}
    </div>
  );
}

export function HeroVisual() {
  return (
    <>
      {/* Phones and tablets: the phone app alone, standing behind a line that crops it. */}
      <div className="lg:hidden flex justify-center overflow-hidden max-h-[460px] pt-1 border-b border-border">
        <Phone className="w-[290px] flex-none self-start">
          <ThemedShot
            priority
            light={appLight}
            dark={appDark}
            sizes="290px"
            alt="Tally's mobile app: net worth, progress to a year-end goal, and safe to spend"
          />
        </Phone>
      </div>

      {/* Desktop: phone and window together span the page's content width, edge to edge. */}
      <div className="hidden lg:block relative pb-14">
        <div className="ml-20 overflow-hidden rounded-[16px] border border-border bg-surface shadow-overlay">
          <ThemedShot
            priority
            light={overviewDesktopLight}
            dark={overviewDesktopDark}
            sizes="(min-width: 1120px) 992px, calc(100vw - 128px)"
            alt="Tally's Overview: net worth, progress to a year-end goal, and safe to spend"
          />
        </div>
        <Phone className="absolute bottom-0 left-0 w-[220px]">
          <ThemedShot priority light={appLight} dark={appDark} sizes="220px" alt="Tally's mobile app" />
        </Phone>
      </div>
    </>
  );
}

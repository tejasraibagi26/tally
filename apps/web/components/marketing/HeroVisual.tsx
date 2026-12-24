import Image, { type StaticImageData } from "next/image";
import { cn } from "@/lib/cn";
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
 *
 * The pair for each shot is swapped by CSS (.theme-light / .theme-dark), as
 * the server can't know the visitor's theme. Lazy loading is what keeps the
 * hidden one from downloading.
 */
function Shot({ light, dark, alt, sizes }: { light: StaticImageData; dark: StaticImageData; alt: string; sizes: string }) {
  return (
    <>
      <Image src={light} alt={alt} sizes={sizes} fetchPriority="high" className="theme-light w-full h-auto" />
      <Image src={dark} alt={alt} sizes={sizes} fetchPriority="high" className="theme-dark w-full h-auto" />
    </>
  );
}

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
          <Shot
            light={appLight}
            dark={appDark}
            sizes="290px"
            alt="Tally's mobile app: net worth, progress to a year-end goal, and safe to spend"
          />
        </Phone>
      </div>

      {/* Desktop: wider than its column on purpose, so it runs off the right edge (the page clips it). */}
      <div className="hidden lg:block relative w-[900px] pb-14">
        <div className="overflow-hidden rounded-[16px] border border-border bg-surface shadow-overlay">
          <Shot
            light={overviewDesktopLight}
            dark={overviewDesktopDark}
            sizes="900px"
            alt="Tally's Overview: net worth, progress to a year-end goal, and safe to spend"
          />
        </div>
        <Phone className="absolute bottom-0 -left-10 w-[190px]">
          <Shot light={appLight} dark={appDark} sizes="190px" alt="Tally's mobile app" />
        </Phone>
      </div>
    </>
  );
}

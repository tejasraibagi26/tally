import Image, { type StaticImageData } from "next/image";
import { cn } from "@/lib/cn";
import overviewDesktopLight from "./shots/overview-desktop-light.webp";
import overviewDesktopDark from "./shots/overview-desktop-dark.webp";
import overviewPhoneLight from "./shots/overview-phone-light.webp";
import overviewPhoneDark from "./shots/overview-phone-dark.webp";
import budgetsPhoneLight from "./shots/budgets-phone-light.webp";
import budgetsPhoneDark from "./shots/budgets-phone-dark.webp";

/**
 * The homepage hero: the real app, captured from the seeded demo account
 * (npm run seed:demo) with the demo banner hidden -- never a real user's
 * data. Overview and Budgets in both themes: 1280x800 for the desktop
 * window, 390x844 for the phone. Recapture when either page changes shape.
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
            light={overviewPhoneLight}
            dark={overviewPhoneDark}
            sizes="290px"
            alt="Tally's Overview on a phone: net worth, progress to a year-end goal, and safe to spend"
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
          <Shot light={budgetsPhoneLight} dark={budgetsPhoneDark} sizes="190px" alt="Tally's Budgets on a phone" />
        </Phone>
      </div>
    </>
  );
}

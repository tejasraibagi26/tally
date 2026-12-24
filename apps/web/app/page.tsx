import type { Metadata } from "next";
import { redirect } from "next/navigation";
import Link from "next/link";
import { auth } from "@/lib/auth";
import { ThemeToggle } from "@/components/ThemeToggle";
import { LogoMark } from "@/components/Logo";
import { FeatureGrid } from "@/components/marketing/FeatureGrid";
import { Faq } from "@/components/marketing/Faq";
import { HeroVisual } from "@/components/marketing/HeroVisual";
import { ArrowRight, Check } from "lucide-react";
import { isDemoAvailable } from "@/lib/demoAccount";
import { DemoCta } from "@/components/demo/DemoCta";
import { SOURCE_URL } from "@/lib/source";
import { APP_VERSION } from "@/lib/version";

const TRUST_POINTS = ["No ads", "No data resale", "Nothing sent to a third-party LLM"] as const;

const STEPS = [
  { n: "01", title: "Connect", body: "Link your bank, card and brokerage accounts through Plaid. Your bank password never reaches Tally." },
  { n: "02", title: "It stays current", body: "New transactions and balances appear on their own, already sorted into categories." },
  { n: "03", title: "Decide", body: "Check what's safe to spend, which budget is running hot, and whether you'll reach your goal." },
] as const;

const H2 = "font-display text-[clamp(28px,3.2vw,44px)] leading-[1.1] text-balance text-text";

const TITLE = "Tally: self-hosted personal finance dashboard";
const DESCRIPTION = "A personal finance dashboard you run yourself. See every account, budget and bill in one place, on your own server.";

export const metadata: Metadata = {
  title: TITLE,
  description: DESCRIPTION,
  openGraph: { title: TITLE, description: DESCRIPTION, siteName: "Tally", type: "website" },
  twitter: { card: "summary_large_image" },
};

export default async function RootPage() {
  const session = await auth();
  if (session?.user) redirect("/overview");

  const demoAvailable = await isDemoAvailable();
  const operatorName = process.env.OPERATOR_NAME?.trim();

  return (
    <div className="min-h-screen bg-canvas overflow-x-hidden">
      <div className="fixed inset-0 -z-10 overflow-hidden" aria-hidden>
        <div
          className="absolute -top-32 -left-32 w-[480px] h-[480px] rounded-full opacity-[0.12]"
          style={{ background: "var(--series-1)", filter: "blur(90px)", animation: "drift 18s ease-in-out infinite" }}
        />
        <div
          className="absolute top-1/3 -right-40 w-[420px] h-[420px] rounded-full opacity-[0.10]"
          style={{ background: "var(--series-7)", filter: "blur(100px)", animation: "drift 22s ease-in-out infinite reverse" }}
        />
      </div>

      <header className="max-w-[1120px] mx-auto px-6 py-6 flex items-center justify-between">
        <div className="flex items-center gap-2">
          <LogoMark size={28} />
          <span className="font-display text-xl text-text">Tally</span>
        </div>
        <div className="flex items-center gap-2 sm:gap-3">
          <Link href="/docs" className="text-sm font-medium text-text-2 hover:text-text transition-colors">
            Docs
          </Link>
          <ThemeToggle />
          {/* Invite-only, so signing in is for the few with an account: the demo gets the button. */}
          {demoAvailable ? (
            <>
              <Link href="/login" className="text-sm font-medium text-text-2 hover:text-text transition-colors">
                Sign in
              </Link>
              <DemoCta className="hidden md:inline-flex h-9 px-4 ml-2 text-sm" />
            </>
          ) : (
            <Link
              href="/login"
              className="ui-btn ui-btn-primary h-9 px-4 inline-flex items-center rounded-control bg-brand text-on-brand text-sm font-medium hover:bg-brand-hover transition-colors"
            >
              Sign in
            </Link>
          )}
        </div>
      </header>

      <main>
        {/* Sections are 72px apart on phones and 120px on desktop: half from each neighbour. */}
        <section className="max-w-[1120px] mx-auto px-6 pt-8 lg:pt-16 pb-9 lg:pb-[60px] grid grid-cols-1 lg:grid-cols-[max-content_minmax(0,1fr)] gap-12 lg:gap-24 items-center">
          <div className="flex flex-col gap-6">
            <span className="text-xs font-medium uppercase tracking-[0.08em] text-brand">Private · Self-hosted · Plaid-powered</span>
            <h1 className="font-display text-[clamp(34px,10.4vw,72px)] lg:text-[clamp(48px,5vw,72px)] leading-[1.02] text-text">
              Every account.
              <br />
              One ledger.
              <br />
              Zero guesswork.
            </h1>
            <p className="text-[18px] text-text-2 max-w-md leading-relaxed">
              A personal finance dashboard you run yourself. See every account, budget and bill in one place, on your
              own server.
            </p>
            {/* With a demo to show, it leads: a visitor who can't sign in to
                an invite-only instance has nothing to do with "Sign in",
                which stays in the header. Without one, signing in is the
                only thing to do here. */}
            <div className="flex items-center gap-4 flex-wrap max-w-md">
              {demoAvailable && <DemoCta />}
              {demoAvailable ? (
                <Link
                  href="/docs"
                  className="ui-btn ui-btn-secondary h-11 px-5 inline-flex items-center rounded-control bg-surface border border-border-strong text-text text-[15px] font-medium hover:bg-sunken transition-colors"
                >
                  Self-host it
                </Link>
              ) : (
                <Link
                  href="/login"
                  className="ui-btn ui-btn-primary h-11 px-5 inline-flex items-center rounded-control bg-brand text-on-brand text-[15px] font-medium hover:bg-brand-hover transition-colors"
                >
                  Sign in
                </Link>
              )}
              <span className="basis-full text-sm text-text-3">
                {demoAvailable ? (
                  <>No sign-up, and nothing to connect. The demo is sample data.</>
                ) : (
                  <>
                    No account? This instance is invite-only, but you can{" "}
                    <Link href="/docs" className="text-text-2 hover:text-brand underline underline-offset-2">
                      self-host your own
                    </Link>
                    .
                  </>
                )}
              </span>
            </div>
          </div>
          <HeroVisual />
        </section>

        <section className="max-w-[1120px] mx-auto px-6 py-9 lg:py-[60px]">
          <h2 className={`${H2} mb-8 lg:mb-12 max-w-3xl`}>Everything a spreadsheet promised and never delivered</h2>
          <FeatureGrid />
          <div className="mt-8 flex flex-col sm:flex-row sm:items-center justify-between gap-5">
            <p className="text-[15px] text-text-2 leading-relaxed max-w-2xl">
              Also inside: rules that categorize for you, tags for trips and projects, card due dates, loans,
              early-retirement planning, and a mobile app.
            </p>
            {demoAvailable && <DemoCta variant="secondary" className="flex-none self-start sm:self-auto" />}
          </div>
        </section>

        <section className="max-w-[1120px] mx-auto px-6 py-9 lg:py-[60px]">
          <h2 className={`${H2} mb-8 lg:mb-12 max-w-3xl`}>Connect once. Tally keeps up.</h2>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
            {STEPS.map((s) => (
              <div key={s.n} className="flex flex-col gap-2">
                <span className="font-display text-4xl text-brand">{s.n}</span>
                <h3 className="text-[17px] font-semibold text-text">{s.title}</h3>
                <p className="text-[15px] text-text-2 leading-relaxed">{s.body}</p>
              </div>
            ))}
          </div>
        </section>

        <section className="max-w-[1120px] mx-auto px-6 pt-9 lg:pt-[60px] pb-[72px] lg:pb-[120px] grid grid-cols-1 lg:grid-cols-[1fr_2fr] gap-8 lg:gap-16">
          <h2 className={H2}>Before you ask</h2>
          <Faq />
        </section>

        {/* The one loud moment: the net worth card's grape, the same in both themes. */}
        <section className="bg-[#5B3BF5] text-white">
          <div className="max-w-[1120px] mx-auto px-6 py-[72px] lg:py-[104px] flex flex-col items-center gap-7 text-center">
            <h2 className="font-display text-[clamp(34px,5vw,64px)] leading-[1.05] text-balance">Your money, your server, your rules.</h2>
            <ul className="m-0 p-0 list-none flex items-center gap-x-6 gap-y-2 flex-wrap justify-center">
              {TRUST_POINTS.map((point) => (
                <li key={point} className="inline-flex items-center gap-1.5 text-[15px]">
                  <Check size={15} strokeWidth={2.5} aria-hidden className="flex-none text-[#FFC53D]" />
                  {point}
                </li>
              ))}
            </ul>
            <div className="flex items-center gap-3 flex-wrap justify-center">
              {demoAvailable && (
                <a href="/demo" className="h-12 px-6 inline-flex items-center gap-2 rounded-full bg-white text-[#4527D9] text-[15px] font-semibold hover:bg-white/90 transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white">
                  Explore the demo
                  <ArrowRight size={16} strokeWidth={2} aria-hidden />
                </a>
              )}
              <Link href="/docs" className="h-12 px-6 inline-flex items-center rounded-full border border-white/50 text-[15px] font-semibold hover:bg-white/10 transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white">
                Read the self-hosting guide
              </Link>
            </div>
          </div>
        </section>
      </main>

      <footer className="max-w-[1120px] mx-auto px-6 py-10 flex items-center justify-between text-[13px] text-text-3 flex-wrap gap-x-8 gap-y-4">
        <span>
          Tally {APP_VERSION}
          {operatorName ? ` · Run by ${operatorName}` : ""}
        </span>
        <nav aria-label="Footer" className="flex items-center gap-x-5 gap-y-2 flex-wrap">
          <Link href="/docs" className="hover:text-text transition-colors">
            Self-hosting guide
          </Link>
          <a href={SOURCE_URL} target="_blank" rel="noreferrer" className="hover:text-text transition-colors">
            Source on GitHub
          </a>
          <Link href="/docs#license" className="hover:text-text transition-colors">
            License
          </Link>
          <Link href="/privacy" className="hover:text-text transition-colors">
            Privacy
          </Link>
        </nav>
      </footer>
    </div>
  );
}

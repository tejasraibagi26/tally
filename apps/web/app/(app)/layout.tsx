import { redirect } from "next/navigation";
import { eq, and, gte, lt, sql } from "drizzle-orm";
import { auth } from "@/lib/auth";
import { db, schema } from "@/db";
import { liveAccount, liveItem } from "@/lib/liveAccounts";
import { SideNav } from "@/components/nav/SideNav";
import { MobileNav } from "@/components/nav/MobileNav";
import { Toaster } from "@/components/ui/Toaster";
import { BootSplash } from "@/components/BootSplash";
import { CalmPages, CalmTabs } from "@/components/calm/CalmNav";
import { calmLook } from "@/lib/lookServer";
import { MOCK_MODE } from "@/lib/config";
import { DemoBanner } from "@/components/demo/DemoBanner";
import { DemoReadOnlyNotice } from "@/components/demo/DemoReadOnlyNotice";
import { monthRange } from "@tally/core/budgetMath";
import { featuredReviewYear } from "@tally/core/yearReview";
import { currentMonthFor, todayFor } from "@/lib/userTimezone";
import { itemStatusToBadge } from "@/lib/freshness";
import { connectionState } from "@tally/core/connectionState";

export default async function AppLayout({ children }: { children: React.ReactNode }) {
  const session = await auth();
  if (!session?.user) redirect("/login");

  const userId = (session.user as { id: string }).id;
  const calm = await calmLook();
  const isDemo = (session.user as { demo?: boolean }).demo === true;
  // Matches the Transactions page's own default (unfiltered) view, which
  // defaults to the current month — this nav badge should read as "how many
  // are waiting in Transactions right now," not an all-time total.
  const { start, end } = monthRange((await currentMonthFor(userId)));

  const [[user], [txnCount], [acctCount], [cardCount], [loanCount], items] = await Promise.all([
    db.select({ name: schema.users.name, email: schema.users.email }).from(schema.users).where(eq(schema.users.id, userId)).limit(1),
    db
      .select({ count: sql<number>`count(*)::int` })
      .from(schema.transactions)
      .where(and(eq(schema.transactions.userId, userId), gte(schema.transactions.postedDate, start), lt(schema.transactions.postedDate, end))),
    // Counts and health cover connected banks only; a disconnected bank's
    // accounts are history now (lib/liveAccounts.ts).
    db.select({ count: sql<number>`count(*)::int` }).from(schema.accounts).where(and(eq(schema.accounts.userId, userId), liveAccount)),
    db
      .select({ count: sql<number>`count(*)::int` })
      .from(schema.accounts)
      .where(and(eq(schema.accounts.userId, userId), eq(schema.accounts.type, "credit"), liveAccount)),
    db
      .select({ count: sql<number>`count(*)::int` })
      .from(schema.accounts)
      .where(and(eq(schema.accounts.userId, userId), eq(schema.accounts.type, "loan"), eq(schema.accounts.isHidden, false), liveAccount)),
    db
      .select({
        institutionName: schema.plaidItems.institutionName,
        status: schema.plaidItems.status,
        lastSyncedAt: schema.plaidItems.lastSyncedAt,
        transactionsUpdateStatus: schema.plaidItems.transactionsUpdateStatus,
      })
      .from(schema.plaidItems)
      .where(and(eq(schema.plaidItems.userId, userId), liveItem)),
  ]);

  // Same contract as the Accounts page, so the sidebar badge and the page's
  // "Needs you" panel always count the same banks.
  const idle = { refreshing: false, linking: false, justReconnected: false, refreshFailed: false };
  const needsYou = items
    .map((i) => ({ name: i.institutionName ?? "A bank", state: connectionState({ ...i, badge: itemStatusToBadge(i.status, i.lastSyncedAt, i.transactionsUpdateStatus) }, idle) }))
    .filter((i) => i.state.needsAttention);

  const navUser = { name: user?.name ?? null, email: user?.email ?? session.user.email ?? "" };
  const navCounts = {
    transactions: txnCount?.count ?? 0,
    accounts: acctCount?.count ?? 0,
    creditCards: cardCount?.count ?? 0,
    loans: loanCount?.count ?? 0,
    accountsAttention: {
      count: needsYou.length,
      blocked: needsYou.some((i) => i.state.level === "blocked"),
      names: needsYou.map((i) => i.name),
    },
  };

  return (
    <div className="flex flex-col h-screen overflow-hidden bg-canvas">
      <BootSplash />
      {isDemo && <DemoBanner />}
      <div className="flex flex-col lg:flex-row flex-1 min-h-0">
        <div className="hidden lg:flex lg:flex-none">
          <SideNav user={navUser} counts={navCounts} mockMode={MOCK_MODE} calm={calm} />
        </div>
        <MobileNav user={navUser} counts={navCounts} mockMode={MOCK_MODE} calm={calm} />
        <div className="flex-1 flex flex-col min-w-0 min-h-0">
          {calm && <CalmPages reviewYear={featuredReviewYear(await todayFor(userId))} />}
          <main className="flex-1 min-w-0 overflow-y-auto">{children}</main>
          {calm && <CalmTabs counts={navCounts} />}
        </div>
      </div>
      {isDemo && <DemoReadOnlyNotice />}
      <Toaster />
    </div>
  );
}

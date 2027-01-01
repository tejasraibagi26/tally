/**
 * Web's user-facing changelog, newest first -- shown at /settings/changelog,
 * reached only from the small version line at the bottom of Settings (kept
 * deliberately out of the way). Add an entry alongside every APP_VERSION
 * bump in lib/version.ts, written for the person using the app, not as a
 * commit message. Starts at 1.5.2, when the version counter was introduced.
 */
export type ChangeKind = "new" | "improved" | "fixed";

export interface ChangelogEntry {
  version: string;
  date: string; // YYYY-MM-DD
  changes: { kind: ChangeKind; text: string }[];
}

export const CHANGELOG: ChangelogEntry[] = [
  {
    version: "2.40.1",
    date: "2027-01-01",
    changes: [{ kind: "improved", text: "In the new look, your goal shows the monthly average behind \"At today's pace\", and which months it's from." }],
  },
  {
    version: "2.40.0",
    date: "2027-01-01",
    changes: [
      { kind: "improved", text: "The new look is easier to read. Home shows your goal, this month, budgets, what's coming up, where you could save and your latest transactions, each with a plain label." },
      { kind: "new", text: "In the new look, the goal page shows what you add each month against what you need, and ways to be on time: save more, move the date or lower the goal." },
      { kind: "improved", text: "Tally no longer suggests saving on costs you can't easily change, like rent, utilities, loans and insurance. Phone, internet and subscriptions can still come up." },
      { kind: "fixed", text: "One big purchase no longer makes it look like you could save that much every month." },
    ],
  },
  {
    version: "2.39.0",
    date: "2027-01-01",
    changes: [
      { kind: "new", text: "Your year in review now plays as a story. It opens by itself the first time, and you can play it again from the page." },
      { kind: "improved", text: "Year in review shows how your goal turned out, your spending against the year before, and your best month for saving." },
      { kind: "improved", text: "Classic overview has been retired. Everyone now has the same Overview and Budgets." },
      { kind: "fixed", text: "On a tag's page, the figures line up and long category names are no longer cut off." },
    ],
  },
  {
    version: "2.38.7",
    date: "2027-01-01",
    changes: [{ kind: "fixed", text: "On Investments, YTD starts from last year's closing value, so early January shows a line instead of a single dot." }],
  },
  {
    version: "2.38.6",
    date: "2027-01-01",
    changes: [{ kind: "fixed", text: "A new goal gets a month to settle in before Tally emails you that it's off track." }],
  },
  {
    version: "2.38.5",
    date: "2026-12-30",
    changes: [{ kind: "improved", text: "The new look is easier on the eyes in dark mode: cards stand out from the page, icons have richer color, and buttons are a deeper violet." }],
  },
  {
    version: "2.38.4",
    date: "2026-12-29",
    changes: [{ kind: "improved", text: "The new look has solid icons for categories, and for the section you're in." }],
  },
  {
    version: "2.38.3",
    date: "2026-12-29",
    changes: [
      { kind: "improved", text: "The new look has more color: each category has its own color and icon, charts have a warm second color, and money in is green." },
      { kind: "fixed", text: "Transportation shows a car, not a dumbbell." },
    ],
  },
  {
    version: "2.38.2",
    date: "2026-12-29",
    changes: [
      { kind: "improved", text: "Tally can now send your goal path and saving ideas to the mobile app, ready for the new look there." },
    ],
  },
  {
    version: "2.38.1",
    date: "2026-12-29",
    changes: [
      { kind: "fixed", text: "In the new look, Year in review shows up in January, once the year is over, and not the rest of the year." },
    ],
  },
  {
    version: "2.38.0",
    date: "2026-12-29",
    changes: [
      { kind: "new", text: "Try the new look: when you'll reach your goal, how this month is going, and where you could save. It's off until you turn it on in Settings, under Display." },
    ],
  },
  {
    version: "2.37.12",
    date: "2026-12-28",
    changes: [
      { kind: "fixed", text: "On a wide screen, the homepage screenshots line up with the rest of the page." },
    ],
  },
  {
    version: "2.37.11",
    date: "2026-12-28",
    changes: [
      { kind: "improved", text: "A simpler sign-in page, and a homepage with current screenshots of the app." },
    ],
  },
  {
    version: "2.37.10",
    date: "2026-12-28",
    changes: [
      { kind: "improved", text: "Labels read as normal sentences instead of small capitals, and text comes in fewer sizes." },
      { kind: "improved", text: "Your net worth and totals show the right figure straight away instead of counting up to it." },
      { kind: "improved", text: "Transactions are calmer: one color per row, and the currency is named once when every row shares it." },
      { kind: "improved", text: "Budgets always shows cents, and a bar's color only tells you about pace." },
    ],
  },
  {
    version: "2.37.9",
    date: "2026-12-28",
    changes: [
      { kind: "fixed", text: "On a phone, Bills, Credit cards and Holdings show amounts and dates without scrolling sideways." },
      { kind: "fixed", text: "On a phone, investment activity shows what each entry was, and large totals on Overview fit their cards." },
      { kind: "improved", text: "Bills shows dates as Jan 1, and marks a bill only when something is different about it." },
    ],
  },
  {
    version: "2.37.8",
    date: "2026-12-26",
    changes: [
      { kind: "improved", text: "Every range on the Investments chart opens now. Time before Tally started tracking shows as 0, and growth still counts from your first recorded day." },
    ],
  },
  {
    version: "2.37.7",
    date: "2026-12-25",
    changes: [
      { kind: "improved", text: "Your next paycheque comes from the deposits filed under your paycheque category, whatever name they arrive with." },
      { kind: "improved", text: "A payday on a weekend or Canadian bank holiday moves to the business day before, never after." },
    ],
  },
  {
    version: "2.37.6",
    date: "2026-12-25",
    changes: [
      { kind: "fixed", text: "Interest, dividends and refunds are never taken for your paycheque, and steady pay is found in more cases: paydays late in the month, a payer whose name changed, and an extra deposit between paydays." },
    ],
  },
  {
    version: "2.37.5",
    date: "2026-12-25",
    changes: [
      { kind: "fixed", text: "Hiding amounts also hides how much your net worth moved this month." },
    ],
  },
  {
    version: "2.37.4",
    date: "2026-12-25",
    changes: [
      { kind: "improved", text: "With amounts hidden, a goal you passed says \"Goal reached\"." },
    ],
  },
  {
    version: "2.37.3",
    date: "2026-12-25",
    changes: [
      { kind: "fixed", text: "The tally mark on a passed goal is white on the purple card in light mode, and its gold stroke isn't cut off." },
    ],
  },
  {
    version: "2.37.2",
    date: "2026-12-25",
    changes: [
      { kind: "fixed", text: "More paid bills are recognised instead of showing as Overdue: ones you added yourself, ones charged early, and ones where the name or total changed." },
    ],
  },
  {
    version: "2.37.1",
    date: "2026-12-25",
    changes: [
      { kind: "fixed", text: "A bill you've paid no longer shows as Overdue when the total changed a little, the charge is still pending, or it went on another card." },
    ],
  },
  {
    version: "2.37.0",
    date: "2026-12-25",
    changes: [
      { kind: "new", text: "Passed your goal and happy with it? \"Not now\" hides the button to raise it or set the next one, on web and in the app. Both stay in Goals." },
      { kind: "improved", text: "Budgets are listed from the biggest amount to the smallest." },
      { kind: "fixed", text: "A goal you passed shows the most recent day you got there, not the first, in case it dipped in between." },
      { kind: "improved", text: "The card for a goal you passed fits small screens: the amount stays on one line." },
      { kind: "fixed", text: "Steady pay is recognised more often: when a payday lands a day or two early for a holiday, after a raise, and when your pay moves to another account." },
    ],
  },
  {
    version: "2.36.0",
    date: "2026-12-25",
    changes: [
      { kind: "new", text: "Your year in review also arrives by email on January 1. It follows the recap switch in Settings, under Notifications." },
    ],
  },
  {
    version: "2.35.1",
    date: "2026-12-25",
    changes: [
      { kind: "fixed", text: "A reached goal says the day you first got there. \"63 days to spare\" read as if that many were left." },
    ],
  },
  {
    version: "2.35.0",
    date: "2026-12-25",
    changes: [
      { kind: "improved", text: "Overview and Budgets now open in the goal view for everyone. Prefer the earlier pages? Turn on Classic overview in Settings, under Display." },
      { kind: "new", text: "Set next year's goal before this year ends. It takes over on January 1." },
    ],
  },
  {
    version: "2.34.0",
    date: "2026-12-25",
    changes: [
      { kind: "new", text: "Reaching your year-end goal gets its own card: what you passed, by how much, how early, and how far you've come." },
      { kind: "new", text: "Forgot your password? Ask for a reset link from the sign-in page." },
      { kind: "improved", text: "Overview shows one daily figure, \"You can spend\": the lower of what your budget and your cash allow, and which one it is." },
      { kind: "improved", text: "In a goal's last two months, Tally says how much is left and how many days, instead of a monthly amount that balloons." },
      { kind: "improved", text: "Setting a goal suggests a target a little past where your pace lands." },
      { kind: "fixed", text: "The Bills total includes bills you added yourself, like rent." },
      { kind: "fixed", text: "Days left in the month count today everywhere, and \"This month\" compares your budget with budgeted spending only." },
    ],
  },
  {
    version: "2.33.2",
    date: "2026-12-24",
    changes: [
      { kind: "fixed", text: "The demo opens in goal view with current figures and no pop-ups." },
    ],
  },
  {
    version: "2.33.1",
    date: "2026-12-24",
    changes: [
      { kind: "fixed", text: "The app screens on the homepage no longer show dark strips between cards." },
    ],
  },
  {
    version: "2.33.0",
    date: "2026-12-24",
    changes: [
      { kind: "improved", text: "The homepage shows real screens for each feature and answers common questions about cost, Plaid and your data. The self-hosting guide starts with a short overview." },
    ],
  },
  {
    version: "2.32.0",
    date: "2026-12-24",
    changes: [
      { kind: "new", text: "A tag's page now lists its transactions, biggest first. Tap one to open it." },
    ],
  },
  {
    version: "2.31.1",
    date: "2026-12-24",
    changes: [
      { kind: "fixed", text: "Overview's net worth change this month now starts from the beginning of this month. It was counting last month too." },
      { kind: "improved", text: "The homepage shows the real mobile app." },
    ],
  },
  {
    version: "2.31.0",
    date: "2026-12-24",
    changes: [
      { kind: "improved", text: "Tagging is quicker: tap a tag you already use on any transaction or rule, or start typing to find it." },
    ],
  },
  {
    version: "2.30.0",
    date: "2026-12-24",
    changes: [
      { kind: "improved", text: "The homepage now shows the real app, with a clearer layout on phones and desktop." },
    ],
  },
  {
    version: "2.29.4",
    date: "2026-12-24",
    changes: [
      { kind: "fixed", text: "Overview's net worth now converts accounts in other currencies, so it matches the Accounts page and the chart." },
      { kind: "fixed", text: "The privacy policy now describes what's stored, what disconnecting a bank keeps, and which services are used." },
      { kind: "fixed", text: "The self-hosting guide no longer runs off the side of the page." },
    ],
  },
  {
    version: "2.29.3",
    date: "2026-12-24",
    changes: [
      { kind: "improved", text: "The homepage and sign-in page now have the same calmer look as the goal view." },
    ],
  },
  {
    version: "2.29.2",
    date: "2026-12-02",
    changes: [
      { kind: "improved", text: "Subscriptions is now called Bills." },
    ],
  },
  {
    version: "2.29.1",
    date: "2026-11-16",
    changes: [
      { kind: "improved", text: "Recap and alert emails are calmer: a soft card on a neutral background instead of heavy outlines and offset shadows." },
    ],
  },
  {
    version: "2.29.0",
    date: "2026-11-13",
    changes: [
      { kind: "improved", text: "Cash flow is easier to read: one bar per month for what you saved (or overspent), with your average marked and this month shown as \"so far\"." },
    ],
  },
  {
    version: "2.28.1",
    date: "2026-11-13",
    changes: [
      { kind: "fixed", text: "The retirement planner's \"spending is an estimate\" note is easier to see in dark mode." },
    ],
  },
  {
    version: "2.28.0",
    date: "2026-11-13",
    changes: [
      { kind: "new", text: "One-time budgets: turn on \"One-time\" when adding a budget for something like a birthday. It's just for that month and won't carry into the next one." },
    ],
  },
  {
    version: "2.27.1",
    date: "2026-11-10",
    changes: [
      { kind: "improved", text: "The net worth chart's range picker slides to the range you choose." },
    ],
  },
  {
    version: "2.27.0",
    date: "2026-11-10",
    changes: [
      { kind: "new", text: "The goal view's net worth chart shows how much it changed, and you can switch it between the past month, 3 months, 6 months and year." },
    ],
  },
  {
    version: "2.26.1",
    date: "2026-11-09",
    changes: [
      { kind: "improved", text: "A paid bill, or a budget from another month, shows its bar in the category's own colour instead of grey." },
    ],
  },
  {
    version: "2.26.0",
    date: "2026-11-09",
    changes: [
      { kind: "improved", text: "Budgets in the goal view are simpler: each row is one bar of what you've spent with a mark for today, one line on how it's going, and what's left. What a budget costs your goal shows only when it costs something." },
    ],
  },
  {
    version: "2.25.2",
    date: "2026-11-09",
    changes: [
      { kind: "improved", text: "The $ in a budget's amount sits inside the field." },
    ],
  },
  {
    version: "2.25.1",
    date: "2026-11-09",
    changes: [
      { kind: "improved", text: "A budget's panel is tidier: See transactions sits under what you've spent, and Remove and Save share one row at the bottom." },
    ],
  },
  {
    version: "2.25.0",
    date: "2026-11-09",
    changes: [
      { kind: "improved", text: "Settings is split into sections with a menu beside them, so each page is short instead of one long scroll." },
    ],
  },
  {
    version: "2.24.1",
    date: "2026-11-09",
    changes: [
      { kind: "improved", text: "The Safe to spend breakdown stands out from the panel instead of blending into it in dark mode." },
    ],
  },
  {
    version: "2.24.0",
    date: "2026-11-09",
    changes: [
      { kind: "new", text: "Tell Tally what an account is really for. On Accounts, tap \"Checking\" or \"Savings\" under a bank account to change it, like a second checking account you keep as savings. Savings don't count toward Safe to spend." },
    ],
  },
  {
    version: "2.23.6",
    date: "2026-11-08",
    changes: [
      { kind: "improved", text: "The net worth chart is drawn in Tally's own color instead of green, matching the app." },
    ],
  },
  {
    version: "2.23.5",
    date: "2026-11-08",
    changes: [
      { kind: "improved", text: "On-pace days now counts every day this month you stayed under your daily pace, like \"6 of 8 days\". A day over no longer resets it to zero." },
      { kind: "improved", text: "The goal bar on Overview is thicker and easier to read." },
    ],
  },
  {
    version: "2.23.4",
    date: "2026-11-07",
    changes: [
      { kind: "fixed", text: "When your bank sent two updates at once, a sync could fail and new transactions would wait for the next one. Both now go through." },
    ],
  },
  {
    version: "2.23.3",
    date: "2026-11-07",
    changes: [
      { kind: "fixed", text: "In \"Why net worth is moving\", the \"Goal needs\" label no longer runs off the edge of the card." },
    ],
  },
  {
    version: "2.23.2",
    date: "2026-11-07",
    changes: [
      { kind: "fixed", text: "The sidebar no longer scrolls as a whole on a short window. Your profile, the display toggles and the version line stay put, and only the list of links moves." },
    ],
  },
  {
    version: "2.23.1",
    date: "2026-11-07",
    changes: [
      { kind: "improved", text: "Headings and figures in the goal view carry more weight again, so a page reads as a hierarchy rather than one flat tone." },
      { kind: "improved", text: "Each budget sentence now bolds the part that matters: whether it carries, the day it runs dry, or the rate that holds it." },
    ],
  },
  {
    version: "2.23.0",
    date: "2026-11-07",
    changes: [
      { kind: "new", text: "Say what a budget is for. Open a budget and write a line like \"the weekly shop\", and it shows under the name on Budgets. It belongs to the category, so you write it once and it stays the same every month." },
      { kind: "fixed", text: "On the goal view, the TODAY mark under a budget bar now sits where today actually falls in the month instead of in the middle, and a line above the list explains what the bar is showing." },
    ],
  },
  {
    version: "2.22.2",
    date: "2026-11-07",
    changes: [
      { kind: "improved", text: "Budgets in the goal view is now a proper table: what each budget is for, what is left, how far that carries you through the month with the dates labelled, and what going over costs your goal." },
      { kind: "improved", text: "The month totals now show what your budgets have cost the goal so far, beside what you have left and spent." },
    ],
  },
  {
    version: "2.22.1",
    date: "2026-11-07",
    changes: [
      { kind: "fixed", text: "In the goal view, cards, buttons and budget meters no longer draw a bright outline in dark mode." },
      { kind: "fixed", text: "The bars on Overview and Budgets are their proper height again instead of being squashed thin." },
    ],
  },
  {
    version: "2.22.0",
    date: "2026-11-07",
    changes: [
      { kind: "new", text: "A new way to read Overview and Budgets, built around your year-end goal. Turn it on under Settings, Display. Net worth leads with your target and where your pace lands you, and your pace splits into what you saved and what markets and debt did, so you can see which half is yours to steer." },
      { kind: "new", text: "Every budget now says how far it carries you: the bar is the month, with a mark for today and a fill that reaches as far as the money lasts at the rate you are going. A full bar lasts the month, a short one names the day it runs out." },
      { kind: "new", text: "Going over a budget is priced in days off your goal date, and Tally says whether it was one charge or a pace that will keep costing you." },
      { kind: "improved", text: "Six months of what you actually saved, drawn against what your goal needs, with the months behind the verdict marked." },
    ],
  },
  {
    version: "2.21.0",
    date: "2026-11-07",
    changes: [
      { kind: "improved", text: "The new Tally preview has been taken down. Everything is back in one place, the way it was, with nothing to switch between -- a reworked design is on the way." },
    ],
  },
  {
    version: "2.20.0",
    date: "2026-11-06",
    changes: [
      { kind: "new", text: "The new Tally is ready to use every day. Switch to it from the sidebar and Tally will open there from now on; switch back anytime from Settings or Classic view." },
      { kind: "new", text: "New screens for Forecast, credit cards, loans, investments, tags, rules and settings, all in the new look." },
      { kind: "improved", text: "Edit budgets, your goal and bills, add a transaction by hand, and rename, sync or disconnect a bank without leaving the new Tally." },
    ],
  },
  {
    version: "2.19.1",
    date: "2026-11-06",
    changes: [
      { kind: "improved", text: "In the new Tally, the net worth chart is bigger and easier to read: pick 3 months, 6 months, a year or all time, see how much it changed, and hover for any day's value." },
    ],
  },
  {
    version: "2.19.0",
    date: "2026-11-06",
    changes: [
      { kind: "new", text: "Try the new Tally: a preview of a calmer, darker Tally that answers \"Where do I stand?\" and \"Can I afford this?\" in plain words. Open it from \"Try the new Tally\" in the sidebar. It uses your real data, and Classic view is one click away." },
    ],
  },
  {
    version: "2.18.4",
    date: "2026-11-03",
    changes: [
      { kind: "fixed", text: "A bank that isn't responding no longer shows the \"needs you\" banner after a retry fails. It only shows once the bank has been down a full day, when signing in again is the fix." },
    ],
  },
  {
    version: "2.18.3",
    date: "2026-11-03",
    changes: [
      { kind: "improved", text: "The \"needs you\" banner only appears when there's something you can fix, like signing in again. A bank that's just having trouble on its side says so on its own card, with Retry." },
    ],
  },
  {
    version: "2.18.2",
    date: "2026-11-03",
    changes: [
      { kind: "fixed", text: "When a bank isn't responding, its card now says so with a Retry button, and the \"needs you\" banner shows, instead of only a \"didn't sync\" message." },
      { kind: "fixed", text: "Quick category chips when adding a transaction in the app load again." },
    ],
  },
  {
    version: "2.18.1",
    date: "2026-11-03",
    changes: [
      { kind: "fixed", text: "When a bank signs Tally out, it's flagged straight away the next time it syncs, so the \"needs you\" banner shows in the app and on the web instead of balances quietly going stale." },
    ],
  },
  {
    version: "2.18.0",
    date: "2026-11-02",
    changes: [
      { kind: "new", text: "Transactions show their category as an icon in its colour, so you can scan a list at a glance. Same icons as the app." },
    ],
  },
  {
    version: "2.17.2",
    date: "2026-11-02",
    changes: [
      { kind: "fixed", text: "Transactions are dated by when you made the purchase, not when the bank posted it, so a purchase on Oct 31 that posts Nov 1 counts in October." },
    ],
  },
  {
    version: "2.17.1",
    date: "2026-11-02",
    changes: [
      { kind: "fixed", text: "Forecast no longer shows a bill as overdue once it has been charged." },
    ],
  },
  {
    version: "2.17.0",
    date: "2026-11-02",
    changes: [
      { kind: "new", text: "A faster Add transaction: type the amount straight away, then click your usual category and the day. Your most-used categories are right there." },
      { kind: "improved", text: "The button tells you exactly what it'll add, like \"Add expense · $42.50\"." },
    ],
  },
  {
    version: "2.16.2",
    date: "2026-11-02",
    changes: [
      { kind: "improved", text: "Behind the scenes: Tally now knows your most-used categories, so the mobile app can offer them one tap away." },
    ],
  },
  {
    version: "2.16.1",
    date: "2026-11-02",
    changes: [
      { kind: "fixed", text: "Adding a transaction, bill, income schedule or rule no longer picks an account for you. You choose it, so nothing lands in the wrong account." },
    ],
  },
  {
    version: "2.16.0",
    date: "2026-11-01",
    changes: [
      { kind: "improved", text: "Dark mode is darker: deeper, near-black backgrounds and cards, so it's easier on your eyes at night." },
    ],
  },
  {
    version: "2.15.3",
    date: "2026-11-01",
    changes: [
      { kind: "fixed", text: "Every page is the same width now, so titles and edges line up as you move around." },
    ],
  },
  {
    version: "2.15.2",
    date: "2026-11-01",
    changes: [
      { kind: "improved", text: "Text sizes and corner rounding are the same from page to page." },
    ],
  },
  {
    version: "2.15.1",
    date: "2026-11-01",
    changes: [
      { kind: "improved", text: "Goals, Loans, Settings, Tags and Year in review show a placeholder while they load instead of a blank page." },
      { kind: "fixed", text: "Buttons that are busy keep their label and size, and look the same everywhere." },
    ],
  },
  {
    version: "2.15.0",
    date: "2026-11-01",
    changes: [
      { kind: "improved", text: "Dark mode pops like light mode: bold outlines, a grape shadow under every card, and a solid grape net worth card." },
      { kind: "improved", text: "Click the build number at the bottom of the sidebar to see what's new." },
    ],
  },
  {
    version: "2.14.3",
    date: "2026-11-01",
    changes: [{ kind: "fixed", text: "On the first of the month, On-pace days says \"New month\" instead of blaming yesterday." }],
  },
  {
    version: "2.14.2",
    date: "2026-10-31",
    changes: [{ kind: "fixed", text: "Signing in on a second phone no longer signs the first one out. Each device keeps its own session." }],
  },
  {
    version: "2.14.1",
    date: "2026-10-31",
    changes: [{ kind: "fixed", text: "Evenings no longer count as tomorrow: This month, net worth history, bills, paydays and new transactions all use your own timezone." }],
  },
  {
    version: "2.14.0",
    date: "2026-10-31",
    changes: [
      { kind: "new", text: "Loans: every mortgage, student, car and personal loan and line of credit in one place, with the rate, next payment and payoff date when your lender shares them." },
      { kind: "improved", text: "Loan payments now come out of Forecast and Safe to spend, so a mortgage is counted before payday." },
    ],
  },
  {
    version: "2.13.2",
    date: "2026-10-31",
    changes: [{ kind: "improved", text: "Behind-the-scenes cleanup: a developer-only design page is no longer reachable on the live site." }],
  },
  {
    version: "2.13.1",
    date: "2026-10-31",
    changes: [{ kind: "fixed", text: "Switching between Goals tabs no longer shifts the page: both use the same width." }],
  },
  {
    version: "2.13.0",
    date: "2026-10-31",
    changes: [{ kind: "improved", text: "Your year-end goal and early retirement plan now live together under Goals, a tab each." }],
  },
  {
    version: "2.12.0",
    date: "2026-10-31",
    changes: [
      { kind: "improved", text: "Forecast is now the one place for what's ahead: Safe to spend sits at the top, then where your balance lands, then every bill, card payment and payday." },
      { kind: "improved", text: "Overview is shorter. The Forecast card and Upcoming list moved into Forecast; open Safe to spend to get there." },
    ],
  },
  {
    version: "2.11.0",
    date: "2026-10-31",
    changes: [
      { kind: "improved", text: "Tally has one look now. The classic look and the \"New look\" switch are gone, and every email uses the new design." },
      { kind: "new", text: "Year-end goal, Safe to spend and Forecast alerts are available to everyone." },
    ],
  },
  {
    version: "2.10.8",
    date: "2026-10-31",
    changes: [{ kind: "improved", text: "Tally's fonts now load from Tally itself, not a third-party font service." }],
  },
  {
    version: "2.10.7",
    date: "2026-10-31",
    changes: [{ kind: "improved", text: "The sidebar's icons match the app's: a house for Overview, two arrows for Transactions." }],
  },
  {
    version: "2.10.6",
    date: "2026-10-31",
    changes: [{ kind: "improved", text: "Confirming a new email and unsubscribing from emails open proper Tally pages, in your look and theme." }],
  },
  {
    version: "2.10.5",
    date: "2026-10-31",
    changes: [{ kind: "improved", text: "The emails for changing your sign-in email look like the rest of Tally's emails, in your chosen look." }],
  },
  {
    version: "2.10.4",
    date: "2026-10-31",
    changes: [{ kind: "improved", text: "More security hardening under the hood: pages only run Tally's own scripts." }],
  },
  {
    version: "2.10.2",
    date: "2026-10-31",
    changes: [{ kind: "fixed", text: "Security updates under the hood. Nothing changes in how Tally works." }],
  },
  {
    version: "2.10.1",
    date: "2026-10-31",
    changes: [{ kind: "improved", text: "Renaming, recolouring or moving a category only changes it for you." }],
  },
  {
    version: "2.10.0",
    date: "2026-10-31",
    changes: [
      { kind: "improved", text: "Changing your password signs you out on every device, phone included." },
      { kind: "improved", text: "Changing your email sends a confirmation link to the new address, and a heads-up to the old one. It changes once you click the link." },
      { kind: "improved", text: "Too many wrong passwords in a row now pause sign-in for 15 minutes." },
    ],
  },
  {
    version: "2.9.2",
    date: "2026-10-31",
    changes: [
      { kind: "fixed", text: "Unsubscribe links in emails work even when you're signed out, and ask before turning anything off." },
      { kind: "improved", text: "More security hardening under the hood." },
    ],
  },
  {
    version: "2.9.1",
    date: "2026-10-31",
    changes: [{ kind: "fixed", text: "Security updates under the hood. Nothing changes in how Tally works." }],
  },
  {
    version: "2.9.0",
    date: "2026-10-30",
    changes: [{ kind: "new", text: "Tally greets you the way the app does: the logo draws itself when you first open it." }],
  },
  {
    version: "2.8.2",
    date: "2026-10-30",
    changes: [
      { kind: "improved", text: "Forecast: What's coming is easier to scan. One block per day, with the balance that day leaves you and a clear flag when it's under your buffer." },
    ],
  },
  {
    version: "2.8.1",
    date: "2026-10-30",
    changes: [
      { kind: "fixed", text: "Forecast, Safe to spend and Upcoming now count every subscription you see in Subscriptions, including new ones and ones running a few days late." },
    ],
  },
  {
    version: "2.8.0",
    date: "2026-10-28",
    changes: [
      { kind: "new", text: "Forecast: where your balance is heading for the next 60 days, day by day, from your pay dates, bills and card statements. It leads with the first day you'd drop below your buffer and what put you there, under Plan ahead in the sidebar." },
      { kind: "new", text: "Overview shows the next 60 days at a glance, and Tally emails you when a day ahead is heading under your buffer." },
    ],
  },
  {
    version: "2.7.2",
    date: "2026-10-28",
    changes: [{ kind: "fixed", text: "Email buttons open the app on an iPad too, not just an iPhone." }],
  },
  {
    version: "2.7.1",
    date: "2026-10-28",
    changes: [{ kind: "improved", text: "Year in review covers whole years: it appears in January for the year that just ended, and past years stay a tap away." }],
  },
  {
    version: "2.7.0",
    date: "2026-10-28",
    changes: [
      { kind: "new", text: "Your year in review sits in the sidebar all year, as a sticker you can't miss." },
      { kind: "new", text: "Buttons in Tally's emails open the mobile app on your phone, with the browser as a fallback." },
    ],
  },
  {
    version: "2.6.1",
    date: "2026-10-28",
    changes: [{ kind: "fixed", text: "\"+ Tag\" on a transaction opens a field you can type in again, instead of doing nothing." }],
  },
  {
    version: "2.6.0",
    date: "2026-10-28",
    changes: [
      { kind: "new", text: "Tags add up a trip, an event or a project across categories: its total, cost per day, day by day and by category, under Tags in the sidebar." },
      { kind: "new", text: "Tag many transactions at once: select them on Transactions and choose Tag." },
      { kind: "improved", text: "A tag on a transaction opens everything with that tag; its × removes it." },
    ],
  },
  {
    version: "2.5.0",
    date: "2026-10-28",
    changes: [{ kind: "new", text: "Year in review: how far your net worth moved, what came in and went out, your top categories and places, and the months that stood out. Overview links to it in December and January." }],
  },
  {
    version: "2.4.7",
    date: "2026-10-28",
    changes: [{ kind: "fixed", text: "The Delete data card's shadow matches its red outline." }],
  },
  {
    version: "2.4.6",
    date: "2026-10-28",
    changes: [{ kind: "improved", text: "A card's payment due day is picked from a small calendar grid instead of a long list." }],
  },
  {
    version: "2.4.5",
    date: "2026-10-28",
    changes: [{ kind: "improved", text: "A card's payment due day is picked as a day of the month, and says what it's for, instead of a box that took any number." }],
  },
  {
    version: "2.4.4",
    date: "2026-10-28",
    changes: [{ kind: "fixed", text: "Safe to spend's breakdown sits on a proper card, and the cushion no longer shows a double minus." }],
  },
  {
    version: "2.4.3",
    date: "2026-10-28",
    changes: [{ kind: "fixed", text: "The sidebar fits on a laptop screen again instead of scrolling." }],
  },
  {
    version: "2.4.2",
    date: "2026-10-28",
    changes: [{ kind: "fixed", text: "In dark mode, cards, panels and buttons show their sticker edge again instead of fading into the background." }],
  },
  {
    version: "2.4.1",
    date: "2026-10-28",
    changes: [{ kind: "fixed", text: "Safe to spend's breakdown opens as a full-height panel on the right, instead of squeezed inside its card." }],
  },
  {
    version: "2.4.0",
    date: "2026-10-28",
    changes: [
      { kind: "new", text: "Safe to spend on Overview: the cash you can spend before your next paycheque without missing a bill or a card payment, with a breakdown one click away." },
      { kind: "new", text: "Tally now finds your paycheque in your deposits and shows the next one under Settings → Income." },
      { kind: "new", text: "Settings → Safe to spend: choose which accounts count, set a cushion, and add a due day for a card your bank doesn't report one for." },
      { kind: "new", text: "An email when safe to spend drops below an amount you choose ($100 to start)." },
    ],
  },
  {
    version: "2.3.3",
    date: "2026-10-28",
    changes: [{ kind: "fixed", text: "\"Always use\" now works for transactions with no merchant name, like paycheques: it remembers your category for deposits that look the same, even when the reference number changes." }],
  },
  {
    version: "2.3.2",
    date: "2026-10-28",
    changes: [{ kind: "improved", text: "Transactions' header no longer has the \"Your money\" label above its title." }],
  },
  {
    version: "2.3.1",
    date: "2026-10-28",
    changes: [{ kind: "improved", text: "A subscription's second charge still counts when it lands a few days off its usual date, as charges often do around weekends." }],
  },
  {
    version: "2.3.0",
    date: "2026-10-28",
    changes: [{ kind: "improved", text: "A new subscription shows up after its second charge, not its third, when both charges have the same name and amount on the same day of the month." }],
  },
  {
    version: "2.2.9",
    date: "2026-10-28",
    changes: [{ kind: "fixed", text: "A dialog's title now lines up with the icon beside it instead of sitting at its top edge." }],
  },
  {
    version: "2.2.8",
    date: "2026-10-28",
    changes: [{ kind: "improved", text: "Removing a budget, a split or a card limit you entered now asks first, so a stray click can't remove it." }],
  },
  {
    version: "2.2.7",
    date: "2026-10-28",
    changes: [{ kind: "fixed", text: "Investments no longer counts a transfer twice when your bank updates it after it settles, which made \"Invested\" too high and growth look negative." }],
  },
  {
    version: "2.2.6",
    date: "2026-10-27",
    changes: [
      { kind: "fixed", text: "If you left an account out when reconnecting a bank, Tally kept showing it and counting its last known balance in your totals, even though the bank had stopped sending it. It now drops out of your net worth, cards and investments, and sits under \"No longer shared\" on Accounts. Its transactions stay in your history, and ticking it again when you reconnect brings it back." },
    ],
  },
  {
    version: "2.2.5",
    date: "2026-10-27",
    changes: [{ kind: "fixed", text: "The Rules table's column headings ran together into one word above the list." }],
  },
  {
    version: "2.2.4",
    date: "2026-10-27",
    changes: [
      { kind: "improved", text: "Rules now reads like Transactions: the list scrolls inside its card with 25 rules to a page, under a header row, so a long list no longer pushes the page down forever." },
      { kind: "improved", text: "A rule's Enabled checkbox is a switch, like everywhere else in Tally." },
      { kind: "fixed", text: "Turning a rule on or off left its switch and Delete button greyed out until you reloaded the page." },
    ],
  },
  {
    version: "2.2.3",
    date: "2026-10-27",
    changes: [
      { kind: "fixed", text: "The Goals chart drew the stretch between today and your deadline as a sliver at the right edge, with the dates bunched up to match. It now spaces the chart by time, so the months still to come take up the room they should." },
      { kind: "improved", text: "The goal amount reads as you type it (65,000, not 65000), the two fields are sized to what they hold, and removing a goal asks first." },
    ],
  },
  {
    version: "2.2.2",
    date: "2026-10-27",
    changes: [{ kind: "new", text: "A How it works button on the Goals page explains your pace, the projection, and what Tally suggests when you're behind." }],
  },
  {
    version: "2.2.1",
    date: "2026-10-27",
    changes: [{ kind: "new", text: "A quick hello to the new look the first time you open Overview, with a one-tap way back to the classic one." }],
  },
  {
    version: "2.2.0",
    date: "2026-10-27",
    changes: [
      { kind: "new", text: "Tally has a new look: brighter colors, new type, charts that run edge to edge, and a few small celebrations along the way. Prefer the old one? Turn off New look at the bottom of the sidebar." },
      { kind: "new", text: "Year-end goals: pick a net worth to reach by Dec 31 and Tally projects where your pace lands, tells you if you're on track, and points to where to find the gap. Find it on Overview." },
    ],
  },
  {
    version: "2.1.9",
    date: "2026-10-27",
    changes: [{ kind: "improved", text: "More polish on the new look we're trying out. Nothing changes for you yet." }],
  },
  {
    version: "2.1.8",
    date: "2026-10-27",
    changes: [{ kind: "improved", text: "More polish on the new look we're trying out. Nothing changes for you yet." }],
  },
  {
    version: "2.1.7",
    date: "2026-10-27",
    changes: [{ kind: "improved", text: "More polish on the new look we're trying out. Nothing changes for you yet." }],
  },
  {
    version: "2.1.6",
    date: "2026-10-27",
    changes: [{ kind: "improved", text: "More polish on the new look we're trying out. Nothing changes for you yet." }],
  },
  {
    version: "2.1.5",
    date: "2026-10-27",
    changes: [{ kind: "improved", text: "More polish on the new look we're trying out. Nothing changes for you yet." }],
  },
  {
    version: "2.1.4",
    date: "2026-10-27",
    changes: [{ kind: "improved", text: "More polish on the new look we're trying out. Nothing changes for you yet." }],
  },
  {
    version: "2.1.3",
    date: "2026-10-27",
    changes: [{ kind: "improved", text: "More polish on the new look we're trying out. Nothing changes for you yet." }],
  },
  {
    version: "2.1.2",
    date: "2026-10-27",
    changes: [{ kind: "improved", text: "More polish on the new look we're trying out. Nothing changes for you yet." }],
  },
  {
    version: "2.1.1",
    date: "2026-10-27",
    changes: [{ kind: "improved", text: "More polish on the new look we're trying out. Nothing changes for you yet." }],
  },
  {
    version: "2.1.0",
    date: "2026-10-27",
    changes: [{ kind: "improved", text: "Groundwork for a new feature we're trying out with the new look. Nothing changes for you yet." }],
  },
  {
    version: "2.0.2",
    date: "2026-10-26",
    changes: [{ kind: "fixed", text: "Investments no longer counts money twice when you link an account later: \"Invested\" and \"added\" were too high and growth too low by that account's earlier deposits." }],
  },
  {
    version: "2.0.1",
    date: "2026-10-26",
    changes: [{ kind: "improved", text: "More groundwork for the new look we're trying out. Nothing changes for you yet." }],
  },
  {
    version: "2.0.0",
    date: "2026-10-26",
    changes: [
      { kind: "improved", text: "More groundwork for the new look we're trying out. Nothing changes for you yet." },
      { kind: "fixed", text: "On Investments, the chart's dates no longer all read the same month when your history is shorter than the range you picked." },
    ],
  },
  {
    version: "1.32.1",
    date: "2026-10-26",
    changes: [{ kind: "improved", text: "More groundwork for the new look we're trying out. Nothing changes for you yet." }],
  },
  {
    version: "1.32.0",
    date: "2026-10-26",
    changes: [{ kind: "new", text: "Groundwork for a new look we're trying out. Nothing changes for you yet." }],
  },
  {
    version: "1.31.2",
    date: "2026-10-25",
    changes: [{ kind: "fixed", text: "Reconnecting a bank that issues new account ids no longer adds a second copy of an account; the existing one is kept with its history." }],
  },
  {
    version: "1.31.1",
    date: "2026-10-25",
    changes: [{ kind: "fixed", text: "An account you untick when reconnecting a bank is now removed from Tally, instead of lingering with its old balance." }],
  },
  {
    version: "1.31.0",
    date: "2026-10-24",
    changes: [
      {
        kind: "new",
        text: "You can now show Tally to someone without handing over your login: share the /demo link and they land in a sample household that can be looked at but not changed.",
      },
    ],
  },
  {
    version: "1.30.5",
    date: "2026-10-20",
    changes: [{ kind: "improved", text: "On Budgets, the left-to-spend summary stays in view as you scroll your categories." }],
  },
  {
    version: "1.30.4",
    date: "2026-10-20",
    changes: [{ kind: "fixed", text: "The \"to review\" count no longer includes transfers, so it matches what Review shows you." }],
  },
  {
    version: "1.30.3",
    date: "2026-10-20",
    changes: [{ kind: "fixed", text: "Review now only shows this month's unreviewed transactions, matching the count on the button." }],
  },
  {
    version: "1.30.2",
    date: "2026-10-17",
    changes: [{ kind: "fixed", text: "Settings is centered on the page again." }],
  },
  {
    version: "1.30.1",
    date: "2026-10-17",
    changes: [{ kind: "improved", text: "Settings drops its side menu; sections are in one column." }],
  },
  {
    version: "1.30.0",
    date: "2026-10-17",
    changes: [
      { kind: "new", text: "Rename a merchant: click its name in the transaction panel. The new name covers every transaction from that merchant, including future ones." },
      { kind: "fixed", text: "When Plaid matches a charge to an unrelated merchant (\"SONNET INSURANCE\" showing as \"Child Net\"), the bank's own description is shown instead, without the wrong logo." },
    ],
  },
  {
    version: "1.29.0",
    date: "2026-10-07",
    changes: [
      { kind: "improved", text: "Add forms (transactions, bills, budgets, rules, income, API tokens) match the rest of the app: a clear close button, Cancel and Save on the right, and a plain explanation with Try again if something goes wrong." },
      { kind: "improved", text: "Adding something now confirms it with a short message naming what was added." },
      { kind: "improved", text: "Undo after editing a budget or transaction uses the same notice as everywhere else." },
      { kind: "improved", text: "Buttons in the transaction and budget panels, the bulk-edit bar and the review queue are consistent, and show a spinner without changing size." },
      { kind: "fixed", text: "Saving a card's credit limit now says so if it fails, instead of silently doing nothing." },
    ],
  },
  {
    version: "1.28.3",
    date: "2026-10-07",
    changes: [{ kind: "fixed", text: "The early-retirement planner loads again." }],
  },
  {
    version: "1.28.2",
    date: "2026-10-07",
    changes: [{ kind: "improved", text: "Accounts: a bank that needs you is shown once, on its own card at the top, instead of also in a separate panel above it." }],
  },
  {
    version: "1.28.1",
    date: "2026-10-07",
    changes: [{ kind: "fixed", text: "Buttons at the top of each page are now all the same size, and a button no longer grows or shrinks while it's working." }],
  },
  {
    version: "1.28.0",
    date: "2026-10-07",
    changes: [
      { kind: "improved", text: "Disconnecting a bank now keeps its history: past transactions still count in spending and budgets. Only its balances leave your net worth." },
      { kind: "new", text: "Disconnected banks are listed on Accounts with a Reconnect button. Reconnecting picks up where you left off, keeping your categories, splits and notes without doubling anything." },
    ],
  },
  {
    version: "1.27.1",
    date: "2026-10-07",
    changes: [{ kind: "improved", text: "When a sync doesn't bring everything in, the notice says plainly what's missing and from which bank, and has a Try again button." }],
  },
  {
    version: "1.27.0",
    date: "2026-10-07",
    changes: [
      { kind: "improved", text: "Settings redesigned: each setting shows its current value at a glance, with a menu on the side to jump between sections." },
      { kind: "improved", text: "Editing your profile, changing your password and wiping your data now happen in their own dialogs instead of forms that were always open." },
      { kind: "improved", text: "Email alerts are simple switches, with the large-purchase amount right on its row and recent alerts shortened to the latest two." },
    ],
  },
  {
    version: "1.26.2",
    date: "2026-10-07",
    changes: [{ kind: "improved", text: "Transactions: removed the \"by you\" / \"by rule\" column from the list. Where a category came from is still in each transaction's details." }],
  },
  {
    version: "1.26.1",
    date: "2026-10-07",
    changes: [{ kind: "improved", text: "Accounts: the connection summary shows how many banks you have, one tally mark per bank colored by its health, and says plainly whether any need you." }],
  },
  {
    version: "1.26.0",
    date: "2026-10-07",
    changes: [
      { kind: "improved", text: "Connecting or reconnecting a bank now shows which bank, what Tally is pulling in, and how it went, including anything that didn't come through." },
      { kind: "improved", text: "If a bank is slow to respond, Tally tells you it's taking longer than usual instead of looking stuck." },
      { kind: "improved", text: "Sync buttons no longer cover the page while they run. You'll get a short confirmation when it's done." },
      { kind: "improved", text: "Revoking a connection lists the exact accounts that will be deleted, and a failed revoke now says so instead of closing." },
      { kind: "improved", text: "Confirmations and errors now appear in Tally's own dialogs instead of the browser's pop-ups." },
    ],
  },
  {
    version: "1.25.2",
    date: "2026-10-07",
    changes: [{ kind: "fixed", text: "A transaction split across categories now counts toward each category's budget and spending total, instead of all landing in the original category." }],
  },
  {
    version: "1.25.1",
    date: "2026-10-05",
    changes: [{ kind: "fixed", text: "Credit cards: a card's last four digits no longer overlap the Visa, Mastercard or Amex mark." }],
  },
  {
    version: "1.25.0",
    date: "2026-10-05",
    changes: [
      { kind: "fixed", text: "A card payment you've already made no longer shows in Upcoming as $0.00. Tally now spots the payment in your transactions, and a partly paid card shows what's left." },
      { kind: "improved", text: "Credit cards redesigned: what you owe, your next payment and credit used up top, then one simple table of your cards." },
      { kind: "new", text: "Each card shows whether its statement is paid in full, partly paid, due soon or overdue." },
      { kind: "new", text: "Cards show your bank's logo and color with the Visa, Mastercard or Amex mark." },
      { kind: "new", text: "Open a card to see its statement cycle, what's left to avoid interest, charges since the statement, and interest rates." },
    ],
  },
  {
    version: "1.24.1",
    date: "2026-10-05",
    changes: [{ kind: "fixed", text: "Merchant logos with dark lettering, like Uber's, are now visible in dark mode." }],
  },
  {
    version: "1.24.0",
    date: "2026-10-05",
    changes: [{ kind: "new", text: "Transactions show the merchant's logo where your bank provides one, instead of just the first letter." }],
  },
  {
    version: "1.23.0",
    date: "2026-10-05",
    changes: [
      { kind: "improved", text: "Editing a transaction is redesigned: the category comes first, with who set it and up to three suggestions one click away." },
      { kind: "improved", text: "Changes save as you make them, with Undo. No more Save and Cancel." },
      { kind: "new", text: "Spreading a prepaid plan now shows the monthly amount before you confirm, and you can change the term or stop it later." },
      { kind: "improved", text: "Splits must add up before they save, with \"Split evenly\" and \"Put the rest in\" to get there fast." },
      { kind: "new", text: "Press j and k to move between transactions without closing the panel, and share a link straight to one." },
      { kind: "fixed", text: "Deleting a transaction you added now asks first." },
    ],
  },
  {
    version: "1.22.0",
    date: "2026-10-05",
    changes: [
      { kind: "improved", text: "Overview: a bill that's past due stays at the top of Upcoming for a few days, marked Overdue, instead of disappearing." },
      { kind: "fixed", text: "A card payment whose bank doesn't report a minimum now says \"Min. unknown\" instead of $0.00." },
    ],
  },
  {
    version: "1.21.2",
    date: "2026-10-05",
    changes: [{ kind: "fixed", text: "Subscriptions: editing a bill's next date now opens in a dialog in the middle of the screen, so you no longer have to scroll the table to reach Save." }],
  },
  {
    version: "1.21.1",
    date: "2026-10-05",
    changes: [{ kind: "improved", text: "Budgets: fixed budgets like rent are marked with a clear \"Fixed\" tag." }],
  },
  {
    version: "1.21.0",
    date: "2026-10-05",
    changes: [
      { kind: "improved", text: "Early retirement redesigned: it leads with the age and year you could retire, with a clearer chart showing when you reach your target." },
      { kind: "new", text: "See what each change is worth in years (save $250 more a month, spend less, different returns) and the milestones on the way, like Coast FIRE." },
      { kind: "improved", text: "The plan now accounts for inflation, so the date is in today's dollars and no longer comes out a few years too early." },
      { kind: "fixed", text: "Accounts in US dollars are converted to CAD before they count toward what you've invested. You can also leave accounts out, like an FHSA saved for a house." },
      { kind: "improved", text: "Changes save as you go. No more Save button." },
    ],
  },
  {
    version: "1.20.0",
    date: "2026-10-05",
    changes: [
      { kind: "new", text: "Transactions: \"Review\" walks you through new transactions one at a time. Press Enter to confirm the category, or pick another. You can tell Tally to always use your pick for that merchant." },
      { kind: "improved", text: "Transactions are grouped by day with each day's total, and each one shows a single clear status (pending, refund, transfer, split…)." },
      { kind: "new", text: "Click a category on any row to change it right there, and see whether a rule, you, or Tally set it." },
      { kind: "new", text: "Select several transactions to categorize, review or exclude them together. Keyboard: j/k to move, x to select, c for category, e to mark reviewed, / to search." },
    ],
  },
  {
    version: "1.19.0",
    date: "2026-10-05",
    changes: [
      { kind: "improved", text: "Budgets redesigned: see what's left to spend and about how much that is per day, with budgets grouped like your categories." },
      { kind: "new", text: "Each budget bar marks where you'd be at an even pace, and warns when you're on pace to go over." },
      { kind: "new", text: "Spending in categories without a budget now shows as \"Not budgeted\", so the month adds up." },
      { kind: "new", text: "Set up a new month in one click: copy last month, or use your 3-month averages." },
      { kind: "improved", text: "Click a budget to see 6 months of history, change it, or remove it (with undo)." },
    ],
  },
  {
    version: "1.18.0",
    date: "2026-10-05",
    changes: [
      { kind: "new", text: "Investments: a chart of your portfolio over time, with the money you put in drawn underneath so you can see your growth. Switch between 1 month and all time." },
      { kind: "improved", text: "Two plain numbers, Invested and Growth, replace the old return tiles." },
      { kind: "improved", text: "Holdings are one list across all your accounts, with the gain on each position. Sort by any column or filter to one account." },
      { kind: "new", text: "Click a holding to see what you paid, how it's split across accounts, and its activity." },
      { kind: "improved", text: "Activity reads plainly (\"Bought 12 XEQT\", \"Dividend from VFV\"), with filters and your income and contributions this year." },
      { kind: "improved", text: "If a brokerage connection needs you, Investments says which holdings are out of date and offers the fix." },
    ],
  },
  {
    version: "1.17.0",
    date: "2026-10-05",
    changes: [
      { kind: "improved", text: "Accounts redesigned: banks that need you are listed at the top with the reason and a one-click fix, and the rest are sorted below." },
      { kind: "new", text: "Click a bank to open its details: when it last synced, its recent sync history, and its actions in one place." },
      { kind: "improved", text: "Each problem gets its own fix: sign in again, renew access before it runs out, retry when the bank itself is down, or sync now." },
      { kind: "new", text: "The Accounts item in the sidebar shows how many banks need you, so a broken connection is visible from any page." },
      { kind: "improved", text: "Bank cards side by side now always line up at the same height, and long account lists no longer scroll inside the card." },
      { kind: "improved", text: "Alert emails about a broken connection open that bank's details directly." },
      { kind: "fixed", text: "Budgets: a budget you've spent exactly in full no longer turns amber." },
    ],
  },
  {
    version: "1.16.2",
    date: "2026-10-01",
    changes: [
      { kind: "fixed", text: "Large purchase alerts no longer go out for old purchases that show up when your bank sends older history. Only purchases from the past week alert." },
      { kind: "improved", text: "Large purchase and subscription alerts say the date of the charge." },
      { kind: "fixed", text: "The monthly recap's subscriptions total no longer counts subscriptions you removed, and counts prepaid plans spread across months at their monthly share, matching the Subscriptions page." },
      { kind: "improved", text: "Subscription totals only count subscriptions Tally found on its own. Bills you add yourself, like rent, stay in the list but aren't counted." },
    ],
  },
  {
    version: "1.16.1",
    date: "2026-10-01",
    changes: [
      { kind: "fixed", text: "Early retirement: Save assumptions now keeps the expenses and contribution you typed in. Use actual switches back to your real spending." },
    ],
  },
  {
    version: "1.16.0",
    date: "2026-10-01",
    changes: [
      { kind: "improved", text: "Adding a budget, bill, transaction or rule now opens a side panel from a button at the top of the page, so there's no scrolling to find the form." },
      { kind: "improved", text: "Income schedules and API tokens in Settings open in the same side panel." },
      { kind: "improved", text: "Page headers show what you're looking at: the period, counts, and when your accounts last synced. Budgets gets a single month picker." },
      { kind: "new", text: "Transactions leads with how much you've spent in the period you're viewing, and how many transactions are left to review." },
    ],
  },
  {
    version: "1.15.2",
    date: "2026-09-30",
    changes: [{ kind: "improved", text: "Alerts come by email, with one switch per alert in Settings → Alerts." }],
  },
  {
    version: "1.15.1",
    date: "2026-09-30",
    changes: [
      { kind: "improved", text: "Alert emails say what happened, why it matters, and link straight to the right page." },
      { kind: "improved", text: "Recent alerts shows when an alert email didn't go through, and why." },
    ],
  },
  {
    version: "1.15.0",
    date: "2026-09-30",
    changes: [
      { kind: "new", text: "Settings → Alerts: choose which budget, large purchase, subscription and connection alerts to get by email, and set your large purchase amount." },
      { kind: "new", text: "Recent alerts are listed in Settings." },
    ],
  },
  {
    version: "1.14.0",
    date: "2026-09-30",
    changes: [{ kind: "new", text: "Tally emails you when a bank connection needs you to sign in again. Alerts for budgets, large purchases and subscription price changes arrive as phone notifications in an upcoming mobile update." }],
  },
  {
    version: "1.13.5",
    date: "2026-09-30",
    changes: [{ kind: "improved", text: "Cash flow's headline puts your savings rate next to the amount, with the description underneath." }],
  },
  {
    version: "1.13.4",
    date: "2026-09-30",
    changes: [{ kind: "fixed", text: "With amounts hidden, Cash flow still shows your savings rate, and the hidden average no longer leaves a gap before its label." }],
  },
  {
    version: "1.13.3",
    date: "2026-09-30",
    changes: [{ kind: "fixed", text: "Transactions, Budgets and Overview switch to the new month at midnight your time, not hours early in the evening." }],
  },
  {
    version: "1.13.2",
    date: "2026-09-30",
    changes: [{ kind: "improved", text: "Hide amounts and Appearance are now rows at the bottom of the sidebar, styled like the rest of it." }],
  },
  {
    version: "1.13.1",
    date: "2026-09-30",
    changes: [{ kind: "improved", text: "The sidebar footer has labeled Hide amounts and Light/Dark buttons, with Settings and Sign out next to your name." }],
  },
  {
    version: "1.13.0",
    date: "2026-09-30",
    changes: [
      { kind: "improved", text: "Reorganized sidebar: Your money, What you have, What you owe and Plan ahead, each with icons. Credit cards now sit under What you owe." },
      { kind: "new", text: "Rules is in the sidebar." },
      { kind: "improved", text: "The FIRE calculator is now called Early retirement." },
      { kind: "improved", text: "Hide amounts, theme, settings and sign out are one row of buttons at the bottom of the sidebar." },
    ],
  },
  {
    version: "1.12.2",
    date: "2026-09-30",
    changes: [{ kind: "fixed", text: "Canadian ETFs like VFV no longer show up as US dollars (and overvalued) when Plaid reports them under their US over-the-counter listing." }],
  },
  {
    version: "1.12.1",
    date: "2026-09-30",
    changes: [{ kind: "fixed", text: "In light mode, the light green highlight on selected items and the active menu item is visible again." }],
  },
  {
    version: "1.12.0",
    date: "2026-09-30",
    changes: [{ kind: "improved", text: "Refreshed light mode: cards stand out more clearly from the background, borders and focus outlines are easier to see, and gains are a distinct green from buttons and links." }],
  },
  {
    version: "1.11.0",
    date: "2026-09-30",
    changes: [{ kind: "improved", text: "The refined dark mode is now the dark mode: higher-contrast text, clearer card edges and borders. The preview switch in Settings is gone." }],
  },
  {
    version: "1.10.2",
    date: "2026-09-30",
    changes: [{ kind: "improved", text: "Easier-to-scan changelog: versions in a side column, changes grouped by type." }],
  },
  {
    version: "1.10.1",
    date: "2026-09-30",
    changes: [{ kind: "new", text: "This changelog." }],
  },
  {
    version: "1.10.0",
    date: "2026-09-30",
    changes: [
      { kind: "improved", text: "Cash flow chart redesigned: income and spend as two lines with the gap shaded green where you saved and red where you overspent. Side-by-side bars until there are 4 months of history." },
      { kind: "new", text: "Cash flow shows your average saved per month and savings rate, and only covers months you have data for." },
    ],
  },
  {
    version: "1.9.0",
    date: "2026-09-30",
    changes: [
      { kind: "new", text: "Prepaid plans can be spread across 3, 6, 9 or 12 months, starting with the month you paid. Pick the length from a transaction or on Subscriptions." },
      { kind: "fixed", text: "Marking a charge as spread after the fact no longer skips the months that already passed." },
    ],
  },
  {
    version: "1.8.0",
    date: "2026-09-30",
    changes: [
      { kind: "improved", text: "Every budget gets its own color, so similar categories are easy to tell apart in charts." },
      { kind: "improved", text: "The net worth chart on Overview now runs the full width of its card." },
    ],
  },
  {
    version: "1.7.1",
    date: "2026-09-30",
    changes: [{ kind: "improved", text: "Menus, dropdowns, dialogs and chart tooltips sit on their own raised surface in the refined dark mode." }],
  },
  {
    version: "1.7.0",
    date: "2026-09-30",
    changes: [{ kind: "new", text: "Refined dark mode preview: higher-contrast text, clearer card edges and borders. Turn it on in Settings › Appearance." }],
  },
  {
    version: "1.6.1",
    date: "2026-09-30",
    changes: [{ kind: "fixed", text: "Hidden amounts now line up on the right in right-aligned columns." }],
  },
  {
    version: "1.6.0",
    date: "2026-09-30",
    changes: [{ kind: "improved", text: "Overview shows your investments total in place of the cash flow tile." }],
  },
  {
    version: "1.5.10",
    date: "2026-09-30",
    changes: [{ kind: "improved", text: "Hide amounts now covers only net worth, income, investment totals and account balances. Spending, transactions and budgets stay visible." }],
  },
  {
    version: "1.5.9",
    date: "2026-09-30",
    changes: [{ kind: "improved", text: "Amounts that arrive without a currency are treated as CAD." }],
  },
  {
    version: "1.5.8",
    date: "2026-09-30",
    changes: [{ kind: "fixed", text: "Holding currencies stay correct on every future sync, not just the first." }],
  },
  {
    version: "1.5.7",
    date: "2026-09-30",
    changes: [{ kind: "fixed", text: "Portfolio value no longer overstates Canadian-listed ETFs (like VFV) by converting them from USD twice." }],
  },
  {
    version: "1.5.6",
    date: "2026-09-28",
    changes: [{ kind: "improved", text: "The version footer shows the exact build you're on." }],
  },
  {
    version: "1.5.5",
    date: "2026-09-28",
    changes: [{ kind: "fixed", text: "The monthly recap email switch now explains itself on hover." }],
  },
  {
    version: "1.5.4",
    date: "2026-09-28",
    changes: [{ kind: "improved", text: "Cleaner version footer, and a proper Clear button in the Transactions filter bar." }],
  },
  {
    version: "1.5.3",
    date: "2026-09-28",
    changes: [{ kind: "fixed", text: "The version footer is centered and shows its tooltip on hover." }],
  },
  {
    version: "1.5.2",
    date: "2026-09-28",
    changes: [{ kind: "new", text: "The app version now shows in the sidebar footer." }],
  },
];

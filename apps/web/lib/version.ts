/**
 * The app's displayed version (shown in SideNav's footer, under the profile
 * row) — not tied to package.json's version, which is a workspace/build
 * concern, not a "what did the user's app just change" one.
 *
 * Bump this by hand on every user-visible change, right alongside the
 * change itself -- and add a matching user-facing entry to lib/changelog.ts: a new feature or a meaningful behavior change bumps minor
 * (1.4.0 → 1.5.0), a bug fix, small tweak, or polish-only change bumps
 * patch (1.5.0 → 1.5.1). Initial value (1.5.2) reflected the run of work
 * already shipped before this counter existed: institution totals + a
 * transactions sync button on mobile (minor), the transactions filter bar
 * rebuild -- instant search, month/range date picking, multi-select
 * accounts (two more minors), then the View-transactions/Clear-button bug
 * fixes and the icon-tooltip sweep (patches). 1.5.3 was this footer's own
 * display fix -- centered layout, "build vX.Y.Z (N)" format, a tooltip that
 * actually shows on hover. 1.5.4 is a follow-up typography pass on that same
 * footer (monospace, muted "Build" label, a top border separating it from
 * the profile row) plus a real button style for the Transactions filter
 * bar's "Clear" (was a bare text link with no visual relation to the rest
 * of the bar's bordered controls). 1.5.5 closes out the icon-tooltip sweep
 * -- the recap-email switch on Settings was the one remaining control with
 * neither a visible label nor a title/aria-label. 1.5.6 swaps the plain
 * incrementing BUILD_NUMBER below for a real build SHA (see BUILD_SHA).
 * 1.5.7 fixes holdings priced at their market quote being stored in the
 * wrong currency (VFV, a CAD ETF, labeled USD and converted twice) -- the
 * currency now comes from the security's listing exchange. 1.5.8 makes
 * that hold on future syncs too: a price counts as the market quote within
 * a relative band (not to the cent), and a missing exchange is logged.
 * 1.5.9 assumes CAD (not USD) wherever a synced amount has no currency.
 * 1.5.10 narrows "hide amounts" to net worth, income, investment totals
 * and account balances -- spend, transactions, budgets etc. stay visible.
 * 1.6.0 swaps Overview's Cash flow tile for an Investments total. 1.6.1
 * keeps hidden-amount dots flush right in right-aligned columns. 1.7.0
 * adds a temporary "Refined dark mode (preview)" toggle in Settings to
 * trial the dark v2 palette side by side before it replaces the current one.
 * 1.7.1 wires --raised/--raised-hover into menus, dropdowns, popovers,
 * modals, side sheets and chart tooltips. 1.8.0 gives every budget its own
 * chart color and makes Overview's net worth chart full-bleed. 1.9.0 lets
 * "Spread across months" split a prepaid plan across 3, 6, 9 or 12 months.
 * 1.10.0 redesigns Overview's cash flow chart (income/spend lines with the
 * gap shaded, paired bars under 4 months of data, a savings headline).
 * 1.10.1 adds a changelog page, linked quietly from the bottom of Settings.
 * 1.10.2 reworks its layout (version rail, changes grouped by kind).
 * 1.11.0 makes the refined dark palette the only dark mode and removes the
 * preview toggle. 1.12.0 refines light mode ("light v2"): white cards on a
 * deeper canvas, AA-passing info/focus ring and input borders, and a
 * greener positive that no longer matches the brand. 1.12.1 deepens --brand-subtle (#E4EEE9 ->
 * #D0E3D9): it was 1.04:1 on the new canvas, so tinted pills vanished.
 * 1.12.2 stops treating a holding Plaid matched to an OTC cross-listing
 * (VFV -> VFVXF, mic OOTC) as USD; the holding's own label decides.
 * 1.13.0 regroups the side nav (Your money / What you have / What you owe
 * / Plan ahead) with icons and dividers, adds Rules to it, renames FIRE
 * calculator to Early retirement, and compacts the footer into an icon row.
 * 1.13.1 replaces that unlabeled icon row with a labeled Hide amounts /
 * theme pill, and moves Settings and Sign out next to the profile.
 * 1.13.2 swaps that pill for two nav-style rows (Hide amounts with a
 * switch, Appearance showing the current theme) above the profile row.
 * 1.13.3 works out "this month" and "today" in the user's timezone
 * (users.timezone) instead of the server's UTC, which rolled the month
 * over at 8 PM Eastern. 1.13.4 tidies Cash flow's headline with amounts
 * hidden: the savings rate (a ratio) stays visible and the masked figure
 * no longer leaves a gap before its label. 1.13.5 restacks that headline:
 * figure + savings-rate chip, then the label and window on a second line.
 * 1.14.0 adds the alerts engine (ALERTS.md): budget steps, connection
 * breaks, large purchases and subscription changes, recorded once each;
 * email for broken connections now, push once the mobile app registers.
 * 1.15.0 adds Settings → Alerts: push/email per type, the large-purchase
 * threshold, show-amounts, a test send and recent alert history.
 * 1.15.1: per-type alert email wording, failed sends shown in Recent
 * alerts, and the test send removed (scripts/delete-test-alerts.ts).
 * 1.15.2 drops push (no iOS push without an Apple Developer account):
 * alerts are email only, on by default for every type.
 * 1.16.0 opens every "add" form (budget, bill, transaction, rule, income
 * schedule, API token) in the same right-hand side panel, from a button
 * in the page header instead of an inline form (components/ui/FormPanel.tsx),
 * and gives every page one shared header (components/ui/PageHeader.tsx):
 * title + context line, with Transactions using the headline-figure variant.
 * 1.16.1 fixes Early retirement's saved assumptions: the expenses and
 * contribution overrides were saved but never loaded back (now kept only
 * when they differ from actual spending, with a "Use actual" reset), the
 * API now accepts the rates as strings (older mobile builds sent them that
 * way and every save 400'd), and a failed save says so. GET
 * /api/transactions also returns a spend/unreviewed summary for mobile.
 * 1.16.2 stops large-purchase alerts for old charges: a sync's "added" rows
 * include Plaid's historical backfill, so a months-old purchase alerted as
 * new. Only charges dated within 7 days alert now, and alert emails carry
 * the charge's date. Also: the monthly recap's subscriptions total counted
 * dismissed streams and ignored spread plans' terms; it, the Subscriptions
 * page and mobile now share @tally/core/subscriptionMath, which also leaves
 * manually added bills (rent) out of the subscriptions total and count.
 * 1.17.0 redesigns Accounts around connection health, sharing
 * @tally/core/connectionState with mobile: a summary band with a health
 * meter, a "Needs you" panel listing each problem with its reason and a
 * state-colored fix (sign in, renew, retry, sync now, reconnect/remove),
 * cards sorted by urgency that size together in pairs (no fixed 440px
 * height), a bank side panel (?bank=<itemId>) with exact times and
 * sync_runs history replacing the "⋯" menu, a sidebar count on Accounts,
 * and a first-run card. Broken-connection alert emails deep-link to the
 * bank's panel. Also keeps an exactly-met budget's bar out of amber.
 * 1.18.0 redesigns Investments (@tally/core/investments, shared with
 * mobile): a value-over-time chart with money-in drawn under it and a
 * 1M/3M/YTD/1Y/All switch (lib/portfolio.ts portfolioHistory, from daily
 * holdings snapshots; also GET /api/investments/history), "Invested" and
 * "Growth" replacing the four stat tiles, allocation by type/account/
 * holding, one holdings table rolled up across accounts with gain per
 * position, sort and an account filter, activity in plain verbs with type
 * filters, a holding side panel (?holding=), and stale-connection notices
 * from connectionState. /api/investments/transactions now returns
 * converted amounts and account names.
 * 1.19.0 redesigns Budgets (@tally/core/budgetView, shared with mobile):
 * "left to spend" with a per-day allowance, rows grouped by parent
 * category in each budget's own color with a pace tick and "On pace for"
 * projection (amber 80-<100%, red overage -- replacing green/amber/red),
 * a "Not budgeted" row, "Worth a look" nudges, one-tap setup for an empty
 * month (copy last month / 3-month averages, POST /api/budgets/setup), a
 * past-month report, and a budget side panel with 6-month history
 * (GET /api/budgets/history), plain toggles and Remove with undo.
 * 1.20.0 redesigns Transactions (@tally/core/transactionView, shared with
 * mobile): rows grouped under sticky day headers with each day's net, one
 * status mark per row, the category chip as an inline picker, who set the
 * category ("by rule / by you / by Tally"), multi-select with a bulk bar
 * (set category, mark reviewed, exclude), keyboard (j/k/x/c/e/Enter, /,
 * Esc), a "To review" filter (?review=1), and "Review N": a one-at-a-time
 * queue in a side panel (GET /api/transactions/review) with suggestions
 * from the merchant's history and "Always use … for <merchant>" rules.
 * 1.21.0 redesigns Early retirement (components/fire/FirePlanner.tsx): the
 * answer first (age and year), a projection chart with the target line,
 * a ±1% return band and the crossing labeled, what-ifs in years,
 * milestones (25/50%, Lean, Coast, FIRE), and levers that autosave --
 * now including inflation (the projection uses the return after
 * inflation; @tally/core/fireMath realReturn) and a choice of which
 * investment accounts count. "Invested today" comes from lib/fire.ts,
 * converted to CAD like Investments (it summed raw balances), and the
 * monthly recap uses the same inputs. Needs migration 0022.
 * 1.21.1 shows a fixed budget's "Fixed" as a chip instead of loose text.
 * 1.21.2 opens Subscriptions' edit-next-date form in a centered dialog
 * (components/subscriptions/NextDueDateEditor.tsx) instead of a popover the
 * table's scroll container clipped.
 * 1.22.0 is the server side of mobile Overview v2: upcoming bills stay
 * listed 3 days past due and come first marked overdue (a card only when
 * Plaid flags isOverdue); a card with no reported minimum has a null amount
 * ("Min. unknown") plus its statement balance; PATCH /api/recurring-streams
 * accepts { dismissed: false } to restore a dismissed stream and GET
 * /api/recurring?dismissed=1 lists them. The web Overview's Upcoming card
 * shows the overdue label and "Min. unknown".
 * 1.23.0 redesigns the transaction edit panel (TransactionDetailPanel.tsx):
 * category first with who set it, up to 3 suggestions (now returned by GET
 * /api/transactions/[id]) and the merchant rule; "How it counts" (excluded,
 * Split and Spread as their own views); note and tags; folded Details.
 * Every change saves on its own with an Undo toast -- only Split, which has
 * to add up first, has a Save. Spread is confirmed with a preview and can
 * change term or stop. Delete asks first. ?tx= deep-links the panel and
 * j/k move between transactions. Rules: @tally/core/transactionView's
 * describeTransactionDetail.
 * 1.24.0 shows merchant logos on transaction rows and the edit panel
 * (components/transactions/MerchantAvatar.tsx), falling back to the first
 * letter. lib/merchantLogos.ts resolves them from what sync already stores:
 * Plaid's logo_url, then a counterparty's logo, then another transaction
 * from the same merchant. GET /api/transactions and /api/transactions/[id]
 * return it as logoUrl.
 * 1.24.1 puts logos on a white tile in both themes; dark marks on a
 * transparent background (Uber's wordmark) disappeared on the dark tile.
 * 1.25.0 redesigns Credit cards around @tally/core/cardView: payments found
 * in a card's transactions since its statement (isCardPayment) or the
 * bank's own record mark it paid, so Upcoming no longer lists a paid card
 * at $0.00 and shows what's left on a partly paid one. The page is flat:
 * You owe / Next payment / Credit used, one table of cards with brand tiles
 * (institutions' color + logo, cardNetwork), and a ?card= side panel with
 * the statement cycle, charges, APRs, name and limit. GET /api/liabilities
 * adds each card's view and an institutions brand map.
 * 1.25.1 moves the large card tile's last four digits to the top-right
 * (they ran into the network mark). The AMEX badge stays on Amex cards
 * even next to Amex's own logo.
 * 1.30.1 drops Settings' sticky section menu; sections stack in one column
 * and the version/Changelog line sits at the bottom at every width.
 * 1.30.2 centers that column on the page.
 * 1.31.0 adds a public read-only demo at /demo: one shareable
 * link signs a visitor into a pre-seeded demo household with no sign-up,
 * and every write is refused at the middleware gate for that session.
 * 1.32.0 adds the Tally Pop UI preview behind a link-only flag: /labs/pop
 * sets the tally-ui cookie (lib/uiFlag.ts), ?off clears it, and
 * globals.css restyles everything under html[data-ui="pop"].
 * 1.32.1 makes /labs/pop a real feature flag (tally-ff-pop): a flagged
 * browser gets a "New look" switch in the sidebar to flip between Pop and
 * the current UI; unflagged browsers see neither.
 * 2.0.0 completes Tally Pop end to end, still behind the flag: the flag is
 * also kept on the account (users.ui_look, migration 0025) so the monthly
 * recap and alert emails have Pop versions; Overview gets a greeting with
 * what's left to spend, a brand net-worth card, an on-pace streak in tally
 * marks and an "N to tally up" banner; the review queue counts in tally
 * marks; overlays, modals, side panels, meters, titles and every chart
 * (edge to edge, labels kept inside) take the new look. Also fixes the
 * Investments chart labelling every tick with the same month on 1Y/All
 * when the history is short.
 * 2.0.1 rounds out Tally Pop: the loader in Pop's colors (a solid tile,
 * marigold crossing), Pop's tab icon (public/icon-pop.svg), and the mobile
 * app's side -- GET /api/account returns uiLook, GET /api/analytics/overview
 * returns the on-pace streak.
 * 2.0.2 fixes Investments' money-in: an account linked after the history
 * began had its backfilled deposits counted on top of its starting value
 * (which already holds them), inflating "Invested"/"added" and pushing
 * growth negative. Contributions now count only after their own account's
 * first snapshot, in the chart history (@tally/core/investments) and the
 * simple return (lib/portfolio.ts).
 * 2.1.0 adds year-end goals, Tally Pop only (the Year-End Goals spec): one
 * net worth target and deadline (goals table, migration 0026), projected
 * from net worth's 3-month pace (@tally/core/goalMath) -- an Overview card,
 * a /goals page with the projection chart, suggested cuts and the form, a
 * line on Budgets, the goal_off_track alert (migration 0027) and a goal
 * section in the Pop recap. A one-time announcement on Overview
 * (users.goals_intro_seen_at, migration 0028); "Not now" leaves the
 * "Set a goal" card in place. GET/PUT/DELETE /api/goals, POST /api/goals/intro.
 * 2.1.1 gives Pop's Overview header a sticker pill for connections that
 * need you (icon + words), in place of the plain red link.
 * 2.1.2: Pop's goal card and "N to tally up" banner fade in with the rest
 * of Overview (reveal), and the hand-built buttons that missed Pop's
 * outline get the ui-btn hooks -- Accounts' fix buttons (StateButton,
 * also on Investments), the public pages' Sign in and the demo CTAs.
 * 2.1.3: the year-end goal's amounts follow "hide amounts" (a goal is net
 * worth) -- card, Goals page header and chart label, Budgets line.
 * 2.1.4 masks those amounts inline (money-fit): plain .money kept each
 * hidden figure's width, leaving gaps in the middle of sentences.
 * 2.1.5 puts the goal card's target on the line under the big figure
 * ("of $X · $Y to go"), so each line is one size, masked or not.
 * 2.1.6 turns Budgets' goal line into a one-line row: "Year-end goal ·
 * On track · $X to go" with a chevron, in place of a wrapping sentence.
 * 2.1.7 leads the goal card with what's left ("$X" / "left to reach $Y by
 * Dec 31"), not net worth again under Overview's net worth card; the Goals
 * page adds "now $Z" (showCurrent), having no net worth card of its own.
 * 2.1.8 sets Cash flow's headline and the budget panel's spent/budget
 * figures in Pop's display face (the ui-figure hook).
 * 2.1.9 leads the Pop recap's goal section with what's left, like the
 * app's goal card, instead of repeating net worth under its own card.
 * 2.2.0 makes Tally Pop the default for everyone: Pop unless a browser
 * chose classic (lib/uiFlag.ts), an account with no choice counts as Pop
 * for emails and alerts (lib/uiLook.ts), the "New look" switch shows for
 * everyone, and Pop's icon is the tab icon (app/icon.svg; classic in
 * public/icon-classic.svg). Year-end goals come with it.
 * 2.2.1 announces the new look once per account on Overview
 * (components/overview/NewLookModal.tsx, recorded in
 * users.seen_announcements by lib/announcements.ts), ahead of the goals
 * intro, which now waits for the next visit.
 * 2.2.2 adds "How it works" to the Goals page (components/goals/
 * GoalHowItWorks.tsx), its words in @tally/core/goalMath GOAL_HOW_IT_WORKS.
 * 2.2.3 puts the Goals chart on a real time scale: the projection is one
 * point months past the last recorded day, and the category axis gave it
 * one day's width, squashing the rest of the year into a sliver at the
 * edge (mobile already scaled by time). The goal form groups the amount's
 * digits as you type, sizes its fields to what they hold instead of
 * stretching the money box across the card, and asks before removing.
 * 2.2.4 gives Rules the table treatment Transactions has: a column header,
 * rows scrolling inside the card and a pager under them, 25 to a page
 * (?page=). The footer both pages share is components/ui/Pager.tsx.
 * Enabled is a Switch, not a checkbox, and no longer sticks disabled after
 * one toggle (the row's busy flag was never cleared on success).
 * 2.2.5 fixes that header, which rendered as one word: RULE_COLUMNS was an
 * export of RuleRow ("use client"), and a server component importing a
 * value from a client module gets a client reference, not the string -- so
 * the header's className lost its grid while the rows kept theirs. It
 * lives in components/rules/ruleColumns.ts now, and the first column is
 * labelled Priority rather than "#".
 * 2.2.6 stops an account the user unticked during a reconnect from counting
 * (accounts.deselected_at, migration 0030). Plaid stops returning it, so
 * nothing ever refreshed it again, but lib/plaidAccounts.ts only dropped
 * the row when nothing hung off it -- one with history stayed live and its
 * frozen balance kept counting in net worth, card and investment totals
 * forever. It's marked instead, and liveAccount/isLiveAccountRow leave it
 * out of everything that reads current money, exactly as they do a
 * disconnected bank's accounts; its transactions still count and the
 * Accounts page lists it under "No longer shared". Ticking it again in
 * Link clears the mark.
 * 2.2.7 prunes investment transactions Plaid reissued under a new id
 * (lib/plaidInvestments.ts): the stale copy counted every Wealthsimple
 * transfer twice in "Invested" and drove growth negative.
 * 2.2.8 asks before every removal that didn't yet: a budget (BudgetPanel)
 * and a split (TransactionDetailPanel) confirm inline, as deleting a
 * transaction does in a panel; a manual card limit (CreditLimitEditor)
 * through useConfirmAction.
 * 2.2.9 centres a dialog's title on its icon tile (DialogHeader): a
 * one-line title with no subtitle sat at the tile's top edge.
 * 2.3.0 finds a monthly subscription from its second charge when the two
 * match exactly -- same name, same amount to the cent, same day of
 * back-to-back months (@tally/core/recurringDetection isMonthlyPair) --
 * instead of waiting ~60 days for a third. Low confidence, like the annual pair.
 * 2.3.1 lets that pair's second charge land up to 3 days either side of the
 * same day, and compares Plaid's authorized_date (when the merchant charged)
 * over the posted date: weekends and settlement lag moved the posted day.
 * 2.3.2 drops the "Your money" label above Transactions' title (and
 * PageHeader's eyebrow prop, which only it used).
 * 2.3.3 offers "Always use … for transactions like …" when Plaid gives no
 * merchant name (payroll deposits): the rule matches the description's
 * words minus anything holding a digit (@tally/core/rulesEngine
 * ruleTargetFor), so a picked category sticks for the next paycheque. The
 * switch used to show only with a merchant, so nothing carried forward.
 * 2.4.0 adds safe to spend, Tally Pop only (the Safe to Spend spec): cash
 * in counted accounts minus bills and card payments due before payday and
 * a cushion (@tally/core/safeToSpend, loaded by lib/safeToSpend.ts, GET
 * /api/safe-to-spend). Payday comes from the synced paycheque
 * (@tally/core/paycheque: same payer, amounts within 15%, a weekly,
 * biweekly, semi-monthly or monthly cadence, the last three on time),
 * else the income schedule, else month end. Overview's right column
 * stacks it over a smaller on-pace card at equal heights, with a ?safe=1
 * breakdown panel. Settings gets "Next paycheque" under Income and a Safe
 * to spend section (accounts that count, cushion, due days for cards that
 * report none; PUT /api/safe-to-spend/settings), and the safe_to_spend_low
 * alert ($100 default, adjustable) emails once per pay window. Uses
 * migrations 0031 and 0032.
 * 2.4.1 renders SidePanel into <body> (createPortal): Overview's reveal()
 * entrance animation leaves a transform on its row, which makes that row
 * the containing block for position: fixed, so the safe to spend panel
 * opened inside the card's row instead of over the window. Also GET
 * /api/safe-to-spend/settings (lib/safeToSpend.ts safeToSpendSettingsFor,
 * shared with the Settings page) for mobile.
 * 2.4.2 draws Pop's hard offset shadow in the ink outline's color in dark
 * mode (--ink-shadow #6E6895): pure black on the #14121F canvas hid the
 * sticker edge of every card, panel and button.
 * 2.4.3 fits the side nav in a ~800px window: it had grown to ~950px (13
 * rows, four dividers with 16px either side, Pop's taller Figtree), so it
 * scrolled on most laptops. Rows and the display toggles go to py-1.5,
 * group gaps to 10px; it still scrolls in a shorter window.
 * 2.4.4 puts the safe to spend breakdown's sum on a real card (Pop's ink
 * outline and shadow; it was a bare tint that vanished in dark mode) and
 * passes its subtracted amounts as magnitudes: the labels carry the minus,
 * so the cushion read "− Cushion −$50.00".
 * 2.4.5 makes a card's due day (Settings → Safe to spend) a select -- Not
 * set, 1st-30th, Last day -- instead of the money field, which took any
 * number of digits; the row says what it's for.
 * 2.4.6 swaps that 32-row select for a day grid popover
 * (components/ui/DayOfMonthPicker.tsx): 1-31, Last day, Clear.
 * 2.4.7 draws the Delete data card's Pop shadow in the same negative tint
 * as its outline (.ui-card-negative), instead of ink beside a red edge.
 * 2.5.0 adds Year in review (/year-in-review, ?year= for past years; GET
 * /api/year-in-review): net worth over the year, money in and out, spend
 * by month, top categories and places, biggest and calmest months, and
 * subscriptions a year, from lib/yearReview.ts and @tally/core/yearReview.
 * Overview shows a Pop banner into it in December and January
 * (reviewSeason).
 * 2.6.0 adds tags as rollups: /tags lists every tag with its net spend,
 * count and dates, /tags/[tag] adds one up (@tally/core/tagView: total,
 * per day, day by day, by category; lib/tags.ts, GET /api/tags and
 * /api/tags/[tag]). Transactions filters by ?tag= (any date unless dates
 * are given, on web and the API), the bulk bar gets Tag
 * (components/transactions/TagPicker.tsx), the panel's tag chips link to
 * their page with a separate ×, and the side nav gets Tags.
 * 2.6.1 stops SidePanel re-focusing itself on every render (its effect
 * depended on callers' fresh onClose; now read through a ref): the "+ Tag"
 * field autofocused, blurred at once and closed, so the button did nothing.
 * 2.7.0 pins a Year in review sticker in the side nav, all year
 * (featuredReviewYear), and sends email buttons through /open
 * (app/open/page.tsx, public in middleware): on a phone it tries
 * tally://<path> -- the app's own scheme, since universal links need a
 * paid Apple Developer account -- with the browser as the fallback; on a
 * computer it redirects to the page. @tally/core/appLinks holds the safe
 * path check and the web-to-app path mapping.
 * 2.7.1 shows Year in review only for finished years: the sticker and the
 * Overview banner in January for the year just ended (featuredReviewYear),
 * and the page and API default to and stop at latestCompleteYear.
 * 2.7.2 lets /open try the app on an iPad: iPadOS Safari reports macOS, so
 * a Mac user agent now gets the page, which checks for a touchscreen
 * (navigator.maxTouchPoints) before trying the app or continuing to the web.
 * 2.8.0 adds Forecast: a projected cash balance for the next 30-90 days
 * (@tally/core/forecast, lib/forecast.ts) built from counted cash, the pay
 * schedule, recurring_streams and card statements, minus a weekday-median
 * estimate of day-to-day spending drawn as a band. It leads with the first
 * day under users.safe_to_spend_cushion rather than the deepest, since that
 * is the one still worth acting on, and names what caused it. Safe to spend
 * is the same sum at one point, and a test pins them together. A new
 * projected_shortfall alert (migration 0033) mails that day once a week,
 * suppressed when safe_to_spend_low already covered the same money, plus an
 * Overview card, a How it works explainer and a one-time announcement.
 * 2.8.1 makes a bill whatever Subscriptions lists (@tally/core/overviewView
 * countsAsBill: not cancelled, money out, or vouched for by the user) in
 * Upcoming, Safe to spend and Forecast alike. MIN_UPCOMING_CONFIDENCE is
 * gone: a subscription found from two matching monthly charges scores 0.4
 * and a late one is at_risk, so both were on Subscriptions and missing from
 * Forecast.
 * 2.8.2 redesigns Forecast's What's coming (ForecastLedger): one block per
 * day with a date tile, a merchant initial per row instead of an unexplained
 * colour square, and the day's closing balance written once under it rather
 * than against its last cash row (no more columns of dashes). A day under
 * the buffer says so with an icon and words; the red row tint broke
 * DESIGN.md's amounts-not-backgrounds rule.
 * 2.8.3 centres that date tile on its day's block instead of pinning it top.
 * 2.8.4 gives What's coming and Assumptions one height side by side: the
 * ledger scrolls inside its card (min 560px) instead of running the page on.
 * 2.9.0 adds mobile's boot splash (components/BootSplash.tsx): the first
 * time the app opens in a tab session, the mark draws itself, "Tally" fades
 * in, and it fades away (~1.6s). Pure CSS so it plays before hydration; the
 * root layout's BOOT_INIT_SCRIPT marks <html data-booted> before first paint
 * on a repeat load or with reduced motion, so it never flashes.
 * 2.9.1 is a security patch: next 15.5.28 (image-optimizer RCE, ISR cache
 * poisoning, Server Actions DoS) and next-auth 5.0.0-beta.32 (fail-open
 * session checks, malformed-Bearer crash), plus Next's bundled postcss
 * forced to 8.5.x via the root package.json override.
 * 2.9.2 hardens what the security review found short of a migration:
 * mobile refresh-token reuse ends every device's session; category ids in
 * requests must be system or the caller's own (lib/categoryAccess.ts);
 * baseline security headers (next.config.ts); constant-cost login misses;
 * timingSafeEqual on CRON_SECRET; CSV formula escaping; Plaid webhook kid
 * negative cache + expired_at; unsubscribe asks before it acts (POST does
 * it), signs under its own label, and no longer sits behind the login gate.
 * 2.10.0 is the rest of that review, on migration 0035: failed sign-ins and
 * current-password checks are rate limited (lib/rateLimit.ts, auth_attempts);
 * sessions carry users.session_version and lib/session.ts refuses an old one,
 * so a password change signs out every web and mobile session; an email
 * change waits for the new address to confirm a signed link
 * (lib/emailChange.ts, /api/account/email/confirm) and tells the old one;
 * the login form only follows a same-site callbackUrl.
 * 2.10.1 ties category edits to the user who made them (migration 0036):
 * renaming, recolouring or moving a system category writes that user's
 * category_overrides row instead of the shared one, and every read goes
 * through lib/userCategories.ts, so no one else sees it. Categories a user
 * creates were already theirs. scripts/claim-category-edits.ts moves edits
 * made before this onto their owner.
 * 2.10.2 upgrades drizzle-orm 0.38 -> 0.45 (identifier-escaping SQL
 * injection fix) with drizzle-kit 0.31, and zod 3 -> 4 (oversized-array
 * memory exhaustion fix). zod 4's record with an enum key demands every
 * key, so alert preferences' channels uses z.partialRecord.
 * 2.10.3 gives every page a per-request CSP nonce (middleware.ts): Next.js
 * stamps its own scripts, app/layout.tsx the inline init scripts, and
 * script-src allows only those ('strict-dynamic' for what they load).
 * Middleware now runs on public pages too, so the session gate moved from
 * the matcher regex into requiresSession(); API calls with no session get
 * a 401 instead of a redirect. Shipped report-only first.
 * 2.10.4 enforces it, after a crawl of every page in production reported
 * no violations. next.config's CSP is API-only: on Vercel a config CSP
 * reached the render in place of middleware's, hiding the nonce.
 * 2.10.5 gives the email-change emails (lib/emailChange.ts) the alert
 * emails' layout in both looks -- label, title, body, why, button, footer
 * -- chosen by wantsPopEmail like every other Tally email.
 * 2.10.6 moves the pages those links open into the app (app/email-change,
 * app/unsubscribe, components/AccountNotice.tsx: the login page's shell),
 * replacing the bare HTML the API routes returned. The routes now only act
 * on the button's POST and redirect back with ?status=; their GET forwards
 * links in emails sent before this to the pages.
 * 2.10.7 matches the side nav's icons to mobile's tab bar: Overview is a
 * house (was a dashboard grid), Transactions two arrows (was a receipt).
 * 2.10.8 self-hosts the five font families (app/fonts, next/font/local):
 * the build no longer fetches from Google, which failed intermittently
 * and, with CI now gating deploys, would have blocked releases.
 * 2.11.0 retires the classic look: Tally Pop is the only one. <html> always
 * carries data-ui="pop" (app/layout.tsx); the "New look" switch, the
 * tally-ui cookie, /labs/pop, PATCH /api/settings/ui-look, the New-look
 * modal, .pop-only/.classic-only and the classic emails are gone, and the
 * goal, safe-to-spend and forecast alerts go to everyone. users.ui_look is
 * left in place, unused, for a later migration to drop.
 * 2.12.0 makes Forecast the one page for what's ahead: Safe to spend heads
 * it (SafeToSpendCard with forecastLink off), and Overview drops its
 * Forecast card and Upcoming list -- the Safe to spend panel links to
 * Forecast instead, and "What's coming" there lists every bill, card
 * payment and payday. GET /api/analytics/overview still returns
 * upcomingBills for mobile builds from before 2.11.0.
 * 2.13.0 folds Early retirement into Goals: /goals has a tab each
 * (components/goals/GoalsTabs.tsx, ?view=retirement), the year-end goal
 * and FIRE planner bodies moved to components/goals/YearEndGoal.tsx and
 * components/fire/RetirementGoal.tsx, the side nav has one "Goals" row,
 * and /fire redirects (keeping ?start=zero).
 * 2.13.1 gives both Goals tabs the same 1280px container (the year-end tab
 * was 880px), so the header and tabs stay put when switching.
 * 2.13.2 returns 404 for /styleguide in production (a build reference,
 * not product), drops upcomingBills from GET /api/analytics/overview and
 * lib/analytics.ts (nothing reads it since mobile 2.11.0; older builds
 * fall back to an empty list), and turns on noUnusedLocals in every
 * workspace.
 * 2.14.0 tracks every kind of debt. Loan accounts (mortgage, student, car,
 * personal, line of credit, ...) already counted against net worth; now
 * /liabilities/get's mortgage and student entries are stored in
 * liabilities_loan (migration 0037), /loans lists every loan with balance,
 * rate, next payment and payoff, the side nav's "What you owe" has a Loans
 * row, and loan payments come out of Forecast (kind "loan") and Safe to
 * spend -- unless a detected bill already is that payment
 * (@tally/core/loans duplicatesBill). GET /api/loans serves mobile.
 * 2.14.1 dates everything in the user's timezone, never the server's UTC
 * day: cashFlowTrend's current month (mobile's "This month" read $0 from
 * 8pm Toronto on the last of the month), net-worth and holdings snapshots,
 * recurring detection, income-schedule paydays (per user in the nightly
 * cron), the recap's FIRE age, and Overview's recent-activity dates. Client
 * code uses the browser's date (lib/localToday.ts): Add transaction's
 * default date, a card's "charges since" link, the side nav's Year in
 * review sticker.
 * 2.14.2 gives each mobile login its own session (refresh-token family,
 * migration 0038): rotation stays in the family, a reused token ends only
 * that family, a token revoked by anything but rotation is a plain 401
 * (replaced_at), and a retry within 30s of a rotation gets a fresh token
 * instead of a sign-out. Before this, reuse ended every device and a token
 * the alarm had revoked counted as reuse too, so two phones kept signing
 * each other out. Logout ends just that device's family.
 * 2.14.3 shows "New month" on the On-pace card on a month's first day, not
 * a 0 with "Yesterday went over" -- yesterday was last month, and no day of
 * this one has finished. Copy lives in @tally/core/popView onPaceLine.
 *
 * 2.15.0 makes dark Pop pop: cream ink outlines over a hard grape shadow
 * (was #6E6895, 3.6:1), the net-worth hero and current nav item in solid
 * grape with white text, the hero on a marigold shadow.
 *
 * 2.15.1 is a consistency sweep: Goals, Loans, Settings, Tags and Year in
 * review get loading skeletons; connection actions, Disconnect, the Safe to
 * spend cushion Save and the API key Copy are the shared Button (spinner
 * beside the label); stray errors use InlineError; the changelog title takes
 * Pop's display face; odd icon strokes snap to 1.75/2.
 *
 * 2.15.2 snaps the last of the sweep to the scale: arbitrary radii become
 * rounded-badge (6) / rounded-tile (10) / the card and panel tokens, and
 * arbitrary text sizes 11/11.5/13/14/14.5 snap to 12/13.5/15; chart labels
 * are 12 and tooltips use the control radius.
 *
 * 2.15.3 puts every in-app page in one frame, .ui-page (1280px, the same
 * gutter and rhythm): Forecast, Tags, a tag and Year in review were 1080,
 * Settings 784, Changelog and the error page 720.
 *
 * 2.16.0 deepens dark Pop toward near-black: canvas #0A0910, surface
 * #14121C, surface-2/raised #1C1A27, sunken #060509, border #252233, and
 * the subtle tints darker to match (web and mobile together; text pairs
 * still AA, text-3 6.3:1 on surface).
 *
 * 2.16.1 never preselects an account: Add transaction, Add bill, income
 * schedules and the rule form's account match start empty, clear on
 * close, and say "Choose an account." instead of silently not submitting.
 *
 * 2.16.2 adds GET /api/categories/top?kind=expense|income: the user's five
 * most-used categories of that kind over the last 90 days (from their own
 * today), for mobile's Add transaction quick-pick chips.
 *
 * 2.17.0 rebuilds Add transaction (AddTransactionForm.tsx) as mobile's
 * approved "quick chips" design: the amount is the hero (display face,
 * focused on open, steps 56 -> 46 -> 38px as it grows, capped at
 * 9,999,999.99), a pill Expense/Income switch, chips for the top-5
 * categories of that kind (GET /api/categories/top, topped up with
 * top-level ones) plus "More categories…", Today/Yesterday/Pick a date
 * chips, an account that's never preselected, and "Add expense · $X"
 * disabled until amount, description and account are set. Category
 * options now carry kind (lib/categoryOptions.ts).
 *
 * 2.17.1: Forecast no longer lists a bill as "Overdue" once its charge has
 * posted. @tally/core's occurrencesFor skips an occurrence when the stream's
 * lastDate landed on or up to 5 days (3 for weekly) before it, which covers
 * a charge that posted while predicted_next_date hadn't moved on yet. Shared
 * with mobile (forecast comes from /api/forecast).
 *
 * 2.17.2: a bank transaction's date is the day the purchase happened
 * (Plaid's authorized_date), not the day it posted, so a charge made Oct 31
 * that posts Nov 1 counts in October everywhere: budgets, totals, lists,
 * recaps, mobile. mapPlaidTransaction stores it in posted_date; migration
 * 0039 (data only) moves existing rows; Plaid's posting date stays in
 * raw.date.
 *
 * 2.18.0: category icons, as on mobile. Transactions, a card's charges and
 * Overview's Recent activity show the category's icon in its color on a
 * soft circle (components/transactions/CategoryAvatar.tsx; the tint is
 * --cat-tint, 15% light / 22% dark) instead of the merchant logo. The icon
 * comes from @tally/core/categoryIcon, now shared with mobile.
 *
 * 2.18.1: a sync or balance refresh that Plaid rejects with
 * ITEM_LOGIN_REQUIRED (or a revoked-access code) now sets the item's status
 * itself (lib/itemStatusFromError.ts) instead of only logging it. Until now
 * only the ITEM webhook did, so a bank whose webhook never came stayed
 * "healthy" and neither app showed the "needs you" banner.
 *
 * 2.18.2: a Plaid/bank outage on a sync (INTERNAL_SERVER_ERROR,
 * INSTITUTION_DOWN…) sets status "error" too, so the card says the bank isn't
 * responding and the "needs you" strip appears, instead of only a
 * "didn't sync" banner over a card that looked fine. No instant email for
 * it (the daily sweep covers a lasting one). Also /api/categories/top casts
 * its day count to int: Postgres read "date - $n" as date - date and every
 * call failed, so Add transaction's quick chips were empty.
 *
 * 2.18.3: the "needs you" strip, Needs you panel, nav badge only count a bank the
 * user can fix -- a sign-in (@tally/core connectionState.needsAttention). A
 * bank that's down on its or Plaid's side keeps its own card notice and
 * Retry, and joins the strip once a retry fails or it's been down a day.
 * The Accounts health strokes go by level, so it isn't drawn healthy.
 *
 * 2.18.4: an "error" (outage) bank joins needs-you only after a full day down,
 * not after a failed retry -- Plaid's own 500s fail every retry, and signing
 * in wouldn't help.
 *
 * 2.19.0: a preview of the new Tally at /new (app/new), reached from "Try the
 * new Tally" in the sidebar. Its own dark shell with three places -- Now,
 * Plans, Everything -- on the same data: net worth first, what makes it up,
 * a "Can I afford it?" box over the 30-day forecast, budgets and goals in
 * plain words, a bills calendar, and an Activity view that can recategorize
 * and teach rules. Shared logic lives in @tally/core/nowView.
 *
 * 2.19.1: the new Now page's net worth chart (components/new/NetWorthTrend)
 * runs full width on real dates, weekly past three months, with a padded
 * scale, $ and month labels, a hover readout, 3M/6M/1Y/All ranges and the
 * change over the chosen range; the goal line shows only when it fits.
 *
 * 2.20.0: the new Tally is complete enough to live in, and opt-in per account
 * (users.new_ui_at, migration 0040, lib/newUi.ts). Opting in (sidebar,
 * the /new banner, or new Settings) sends classic pages that have a new
 * counterpart to it; "Classic view" opts out. New: Forecast, Cards, Loans,
 * Investments, Tags, Settings and Rules screens; budgets, the goal, bills,
 * hand-added transactions, account names, bank sync and disconnect all edit
 * in place. Classic full settings, the advanced rule editor, year in review
 * and FIRE stay classic and reachable.
 *
 * 2.21.0: the new Tally is gone -- app/new, components/new, lib/newData.ts,
 * lib/newUi.ts, the new-ui opt-in route and @tally/core/nowView are all
 * removed, the sidebar's switch with them, and classic pages no longer
 * redirect anyone. users.new_ui_at is dropped in migration 0041 (IF EXISTS,
 * so it's a no-op wherever 0040 never ran). The design it piloted read well
 * but didn't match how Tally is actually used day to day; a fresh pass
 * starts from where you stand and what each budget is for.
 *
 * 2.22.0: the goal view, opt-in per account (users.goal_view_at, migration
 * 0042, lib/goalView.ts) and not a second app: it changes what /overview and
 * /budgets render, and adds data-skin="quiet" to <html> for Pop with the ink
 * outlines, hard shadows and big radii dialled off. Overview gains the net
 * worth hero with its goal bar and verdict, the pace split into saving vs
 * markets and debt, a six-month saving record against what the goal needs,
 * and what this month's budgets are costing the goal. Budgets draws each row
 * as the month with a runway (@tally/core/budgetRunway) and prices overages
 * in days (@tally/core/goalCost). Toggle in Settings > Display.
 *
 * 2.22.1: the quiet skin stopped at the rules that draw outlines and left
 * --ink itself alone, so everything it didn't override kept drawing Pop's
 * outline, which is cream (#F6F1E7) in dark. --ink and --ink-shadow are now
 * retuned in the skin, which covers the components that set
 * border-[var(--ink)] inline too; .ui-meter's 2px outline is cleared (only
 * its shadow was). Dropping .ui-meter from the pace split and runway bars
 * also un-squashes them: it forces height 12px above Tailwind's h-*, so a
 * 32px bar and an 8px bar were both rendering at 12.
 *
 * 2.22.2: Budgets on the goal view is the screen the design called for,
 * not two columns bolted onto the classic list. Its body is its own
 * component (components/goalview/BudgetsGoalView) and BudgetsView goes back
 * untouched: a totals strip carrying what the month costs the goal, then a
 * four-column table of budget and what it's for, what's left as a display
 * figure over the exact amount, the runway with its calendar labelled at
 * both ends and today, and what the row costs the goal. Rows are flat, not
 * grouped by parent, because the runway only reads as a comparison when
 * every row shares one calendar. "What it's for" is the parent category,
 * fixed-amount and rollover, since budgets have no description of their own.
 *
 * 2.23.0: budgets get a real "what it's for" (migration 0043), written in
 * the budget panel and shown under the name on the goal view. It lives on
 * the category, not the month's budget row, so it holds across months with
 * no copy-forward: on categories for a user's own, and on category_overrides
 * for a system one, which lib/userCategories.ts resolves the same way as
 * name, colour, icon and parent. Without one, the row still falls back to
 * parent, fixed-amount and rollover.
 *
 * Also fixes the runway axis: TODAY was spaced with justify-between, so it
 * sat at the middle of the row rather than over the tick (on day 7 of 30 it
 * pointed at the 50% mark). It is positioned by the tick now, an end label
 * drops out when they would collide, the tick itself is 2px instead of a 1px
 * line lost in a colour change, and one line under the headings says what
 * the grey and the coloured stretch of every bar actually mean.
 *
 * 2.23.1: hierarchy. The de-pop had taken every heading down a step at once
 * (display 800 to 500, page titles to 600, card titles to 600), which
 * flattened the page rather than quieting it; weight comes back a notch and
 * the loose tracking and hairlines carry the calm instead. budgetRunway now
 * returns `parts` beside `sentence`, so a view can bold the verdict and the
 * figure it hangs on rather than printing one flat string; joining the parts
 * reproduces the sentence exactly, which a test pins. GET /api/account also
 * reports goalView, for mobile's copy of the opt-in.
 *
 * 2.23.2: the sidebar stops scrolling as a whole. overflow-y-auto moves off
 * the <nav> and onto the link list, which takes flex-1 and min-h-0, so a
 * short window scrolls the links and leaves the brand, display toggles,
 * profile row and build line in place. Before, anything added to the footer
 * could push them out of view, which is what the goal view's way in did:
 * it was a two-line bordered card and is now one row in the same shape as
 * the links above it, with a New pill.
 *
 * 2.23.3: the pace split's "Goal needs $X" ran off the card. The label was
 * anchored by its left edge at the dashed mark, which sits 88% along, and
 * it doesn't wrap. It hangs to the left of the mark now, on web and mobile.
 *
 * 2.24.0: account kinds can be retagged. Plaid's subtype stays the default,
 * but a bank account's "Checking" / "Savings" caption on Accounts is now a
 * picker, saved as accounts.subtype_override (migration 0044). The effective
 * kind (@tally/core/accountKind's effectiveSubtype) feeds the label and
 * safe-to-spend / forecast's counts-as-cash default; changing it clears an
 * earlier counts-as-cash choice. GET /api/accounts sends the effective kind
 * as subtype, plus plaidSubtype and subtypeOverride for mobile's picker.
 *
 * 2.24.1: the Safe to spend panel's breakdown card is brand-tinted
 * (bg-brand-subtle, --brand-border edge). In Pop dark its --surface-2 was
 * the side panel's own --raised (#1C1A27), so only a faint outline showed.
 *
 * 2.25.1: the budget panel's actions. "See transactions" was a hand-rolled
 * square button beside a pill Save; it's a "See transactions →" link under
 * the Spent figure now. Remove budget and Save share one bordered footer
 * row (Save reads "Saved" while nothing has changed).
 *
 * 2.25.2: the budget panel's $ sits inside the amount field (absolute,
 * pl-7), like FormPanel's AmountInput, instead of hanging outside it.
 *
 * 2.26.0: the goal view's Budgets rows go from four columns to three. The
 * bar fills with what's spent (with a mark for today) instead of the runway
 * from today, so it needs no explanatory paragraph or calendar labels; one
 * status line goes under it (@tally/core/budgetStatus), and the "Costs the
 * goal" column is gone: the cost rides on the status line only for rows that
 * have one, the total stays in the totals strip. Colour means one thing:
 * brand on track, marigold ahead of pace, red over, grey settled. Classic
 * Budgets and mobile are unchanged.
 *
 * 2.27.1: that range control is a sliding pill (the selection glides
 * between equal-width segments; no motion under reduced-motion).
 *
 * 2.27.0: the goal view's "Net worth over the year" card gets mobile's
 * change chip and 1M/3M/6M/1Y range pills (goalview/NetWorthRangeCard).
 *
 * 2.26.1: a settled budget bar (paid, or not this month) wears the
 * category's own series colour instead of border-strong grey.
 *
 * 2.25.0: Settings splits into sections, one URL each, with a menu beside
 * them (a pill row on narrow screens): Account at /settings, then
 * /settings/notifications, /income, /display, /data, /danger -- a
 * (sections) route group whose layout holds the menu, so the changelog
 * keeps its own header. Each page loads only what it shows. Old
 * /settings#anchor links are forwarded client-side by SettingsNav
 * (legacySettingsHashTarget); in-app links, alert emails and the recap's
 * preferences link use the new URLs, and core appLinks maps them for the
 * app.
 *
 * 2.28.0: one-time budgets (budgets.is_one_time, migration 0045): set for
 * one month only -- skipped by the month carry-forward and setup copy, no
 * rollover in or out -- with a "One-time" tag on the row.
 *
 * 2.28.1: the FIRE planner's "spending is an estimate" notice gets an info
 * icon and a stronger tint so it reads in dark mode (info-subtle alone
 * barely separated from the card).
 *
 * 2.29.0: Cash flow redraws as one bar per month for what was kept (green
 * up, coral down when overspent) with the amount on each bar, a dashed
 * average line, and the month in progress hatched as "so far" -- replacing
 * the income/spend gap lines, whose partial edge months read as a crash.
 *
 * 2.29.1: the recap and alert emails drop the Pop outlines and hard
 * shadows for the calm look the mobile app uses: 1px hairline cards, 12px
 * corners, #F6F4F0 canvas, sentence-case labels, marigold kept to badges.
 *
 * 2.29.2: the Subscriptions page is renamed Bills (title, side nav, Forecast
 * copy); the route and the subscription labels elsewhere stay.
 *
 * 2.29.3: signed-out pages (homepage, login, docs, privacy, email links)
 * wear the quiet skin instead of full Pop. Signing in and entering the demo
 * now load a fresh document, so <html> always carries the account's skin.
 *
 * 2.29.4: Overview's net worth converts each balance before summing, as
 * Accounts and the snapshots already did (it added raw USD to CAD). The
 * nightly cron re-seeds an existing demo (lib/demo/resetDemo.ts). /privacy
 * matches what the app does and names the operator from OPERATOR_NAME /
 * OPERATOR_EMAIL. /docs no longer overflows its column.
 *
 * 2.30.0: the homepage hero shows the app itself (components/marketing/
 * HeroVisual.tsx, captured from the demo account) under a larger headline,
 * with left-aligned sections on one 120px/72px rhythm. The signed-out theme
 * switch is an icon button.
 *
 * 2.31.0: tags in use are one-tap chips in the transaction panel and the
 * rule form (TagSuggestions.tsx, @tally/core/tagView's suggestTags). Typing
 * narrows them, and a tag that only differs by case reuses the existing one.
 *
 * 2.31.1: Overview's net worth change "this month" measured from the start of
 * last month; it now starts from the last snapshot before this month, like
 * mobile. The homepage's phone shows the iOS app.
 *
 * 2.32.0: a tag's page lists its transactions, biggest first (tagView's
 * byTransaction, also in GET /api/tags/[tag]).
 *
 * 2.33.0: homepage: features shown by real app crops (FeatureGrid.tsx, which
 * replaces the rotating mock demos), a FAQ, a grape closing band, the demo as
 * the main button throughout, and a source link. The self-hosting guide opens
 * with what it takes. Links shared to the site have a preview image.
 *
 * 2.33.1: the homepage's feature shots have transparent gaps between cards.
 *
 * 2.33.2: opening /demo rebuilds a demo that predates goal view, once
 * (lib/demo/refreshOutdatedDemo.ts), instead of waiting for the nightly job.
 *
 * 2.37.8: every Investments chart range opens; days before the first snapshot
 * are drawn as 0 (@tally/core/investments summarizeRange).
 *
 * 2.37.9: phone layouts. Bills (below xl) and Credit cards (below lg) are
 * stacked rows instead of a scrolling table; Holdings drops to two columns.
 *
 * 2.37.10: labels are sentence case through one class (ui-label), type steps
 * merged, figures no longer count up, empty states hold still.
 *
 * 2.37.11: homepage and sign-in lose their hidden drifting blobs and extra
 * labels; the steps are counted in tally marks; every web shot recaptured
 * from the demo as of 2026-12-24, so it agrees with the iOS shot.
 *
 * 2.37.12: the homepage hero stacks on desktop, so its shots keep to the same
 * 1120px grid as the sections below instead of running past it.
 *
 * 2.38.0: a pilot of the calm look, off by default, turned on per browser in
 * Settings > Display (lib/look.ts): its own themes (app/calm.css), a goal-first
 * home, Spending and Plan pages, and four sections in the menu
 * (components/calm).
 *
 * 2.38.1: in the calm look, Year in review shows in January only
 * (featuredReviewYear), as it does everywhere else.
 *
 * 2.38.5: the calm look's dark theme (app/calm.css): lighter cards with an
 * outline, --cat-tint / --cat-ink for icon circles, and violet split in two:
 * --brand-fill (bg-brand) for fills, --brand for links and chart lines.
 * --on-tone is text on a status-coloured button.
 *
 * 2.38.6: the off-track goal alert waits until the goal is a month old
 * (goalAlertsFrom); it used to go out on Jan 1, the day next year's took over.
 *
 * 2.38.7: Investments' YTD opens on last year's close, so January isn't one
 * dot, and the chart opens on the range reaching furthest back
 * (@tally/core/investments defaultRange), which in January isn't YTD.
 *
 * 2.39.0: the year in review plays as a story (components/year, rules in
 * @tally/core/yearStory), once by itself (seen_announcements
 * "year-story:<year>") and then from a button, in the palette of the look
 * that's on. The page adds the goal's result, spending against the year
 * before and the best month for saving. Classic overview is gone: lib/goalView,
 * its setting and API. A tag's figures share one card.
 *
 * 2.40.0: the new look reads plainly: Home and the goal page (components/calm/
 * GoalHome, GoalCard, GoalPlan) give each figure a label, with the wording and
 * rules in @tally/core/homeView. Fixed costs (@tally/core/fixedCosts,
 * lib/fixedCosts) are never offered as savings, in either look, and a usual
 * month is the middle of the last three, so one big purchase doesn't count.
 *
 * 2.40.1: the goal card says what today's pace is, and the months it's the
 * average of (@tally/core/homeView paceBasis).
 */
export const APP_VERSION = "2.40.1";

/**
 * A short (7-char) git commit SHA identifying the exact commit this build
 * was compiled from -- resolved once at build time in next.config.ts
 * (VERCEL_GIT_COMMIT_SHA on Vercel, `git rev-parse` locally) and inlined
 * into the client bundle via NEXT_PUBLIC_BUILD_SHA. Unlike a hand-maintained
 * counter, this can't drift out of sync with what's actually deployed --
 * there's nothing to remember to bump. "dev" is only ever seen if both the
 * env var and a local git checkout are unavailable (e.g. building from a
 * source tarball with no .git directory).
 */
export const BUILD_SHA = process.env.NEXT_PUBLIC_BUILD_SHA ?? "dev";

/**
 * Costs Tally never suggests saving on: the ones set by a contract, a meter
 * or a need rather than by choice. A utility bill goes up and down, but not
 * because someone decided to spend less, so its cheapest month isn't a goal.
 *
 * Phone and internet stay open to suggestions, though they're bills too: a
 * cheaper plan is a real way to pay less. So do subscriptions.
 */

/** Built-in groups that are fixed as a whole, by slug (apps/web/lib/categoryTaxonomy.ts). */
const GROUPS = ["rent-and-utilities", "loan-payments", "medical", "government-and-non-profit"];
const SINGLES = new Set(["general-services-insurance", "general-services-childcare", "general-services-education"]);
const REDUCIBLE = new Set(["rent-and-utilities-telephone", "rent-and-utilities-internet-and-cable"]);

/** What someone calls one they made themselves. */
const NAMES = /\b(rent|mortgage|condo fees?|strata|hydro|electric(ity)?|utilit(y|ies)|heating|water bill|insurance|tax(es)?|loans?|child ?care|day ?care|tuition|child support|alimony)\b|^water$/i;

export interface CostCategory {
  slug: string;
  name: string;
  /** One the person made, whose slug says nothing about what it is. */
  custom: boolean;
  /** The group it sits under, if any. */
  parentSlug?: string | null;
}

const inGroup = (slug: string) => GROUPS.some((g) => slug === g || slug.startsWith(`${g}-`));

export function isFixedCost({ slug, name, custom, parentSlug }: CostCategory): boolean {
  if (custom) return NAMES.test(name) || (parentSlug != null && GROUPS.includes(parentSlug) && !/\b(phone|mobile|cell|internet|cable|wi-?fi)\b/i.test(name));
  return !REDUCIBLE.has(slug) && (SINGLES.has(slug) || inGroup(slug));
}

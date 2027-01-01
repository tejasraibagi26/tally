/**
 * "Where you could save": the rules over each category's own recent months,
 * shared by web and mobile. The months themselves come from the server
 * (apps/web/lib/spendingRoom.ts, GET /api/spending-room). Money in cents.
 */
import type { SavingRoom } from "./goalPath";

/** Room smaller than this isn't worth a suggestion, cents. */
const MIN_ROOM = 2000;

export interface CategoryMonths {
  id: string;
  name: string;
  /** Its chart colour, 1-8. */
  colorSlot: number;
  /** This month so far. */
  spent: number;
  /** This month's budget, rollover included; null without one. */
  budget: number | null;
  /** Set amounts, for comparing one month's budget with the next. */
  amounts: { last: number | null; now: number | null; next: number | null };
  /** Not one to suggest saving on: a fixed cost (fixedCosts), or a budget marked as a fixed amount. */
  fixed: boolean;
  /** Oldest first, ending with this month; starts at the first full month on record. */
  months: { month: string; spend: number }[];
  /** Null when there's no usual month to compare with. */
  room: (SavingRoom & { lowMonth: string }) | null;
}

/** The next budget is lower than this month's: a cut that starts on the 1st. */
export const isPlannedCut = (c: CategoryMonths) => c.amounts.next != null && c.amounts.next !== c.amounts.now && c.room != null && c.amounts.next < c.room.usual;
/** This month's budget is lower than last month's: a cut being kept to now. */
export const isActiveCut = (c: CategoryMonths) => c.amounts.now != null && c.amounts.last != null && c.amounts.now < c.amounts.last;

/** What next month's lower budgets free up a month, against the usual month. */
export function plannedSaving(rows: CategoryMonths[], except?: string): number {
  return rows.filter((c) => c.id !== except && isPlannedCut(c)).reduce((s, c) => s + c.room!.usual - c.amounts.next!, 0);
}

/** Where there's room, biggest first: not a fixed bill, and not already being cut. */
export function savingIdeas(rows: CategoryMonths[]) {
  return rows
    .filter((c): c is CategoryMonths & { room: NonNullable<CategoryMonths["room"]> } => !!c.room && c.room.room >= MIN_ROOM && !c.fixed && !isPlannedCut(c) && !isActiveCut(c))
    .sort((a, b) => b.room.room - a.room.room);
}

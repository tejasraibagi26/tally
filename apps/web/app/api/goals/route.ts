import { route } from "@/lib/log";
import { NextResponse } from "next/server";
import { z } from "zod";
import { requireUserId } from "@/lib/session";
import { todayFor } from "@/lib/userTimezone";
import { NEXT_GOAL_READY, archiveGoal, goalSummary, goalsInForce, goalsIntroSeen, markGoalsIntroSeen, saveGoal, saveNextGoal, suggestedGoal } from "@/lib/goals";

/**
 * The year-end goal (lib/goals.ts): one per user, so one resource.
 * GET → a GoalSummary or { goal: null, suggested }, plus introSeen (the
 * one-time announcement, POST /api/goals/intro); PUT sets or changes it, or
 * next year's with { next: true }; DELETE removes it. Web and mobile (bearer token) both use it; only the
 * Tally Pop UI links to it.
 */
async function user(req: Request): Promise<string | null> {
  try {
    return await requireUserId(req);
  } catch {
    return null;
  }
}

async function GET_handler(req: Request) {
  const userId = await user(req);
  if (!userId) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const [summary, introSeen] = await Promise.all([goalSummary(userId), goalsIntroSeen(userId)]);
  return NextResponse.json({ ...(summary ?? { goal: null, suggested: await suggestedGoal(userId) }), introSeen });
}

const bodySchema = z.object({
  targetCents: z.number().int().positive().max(1_000_000_000_00),
  deadline: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).optional(),
  /** Next year's goal rather than this one's (deadline is ignored: it's that Dec 31). */
  next: z.boolean().optional(),
});

async function PUT_handler(req: Request) {
  const userId = await user(req);
  if (!userId) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const parsed = bodySchema.safeParse(await req.json().catch(() => ({})));
  if (!parsed.success) return NextResponse.json({ error: "Invalid request" }, { status: 400 });
  if (parsed.data.next && !NEXT_GOAL_READY) return NextResponse.json({ error: "Next year's goal can't be set yet." }, { status: 400 });
  if (parsed.data.next) await saveNextGoal(userId, parsed.data.targetCents);
  else {
    const { next } = await goalsInForce(userId, await todayFor(userId));
    if (next && parsed.data.deadline && parsed.data.deadline >= next.deadline) {
      return NextResponse.json({ error: "That date runs into your next goal. Pick an earlier one." }, { status: 400 });
    }
    await saveGoal(userId, parsed.data);
  }
  // Setting one counts as seeing the announcement (from any screen).
  await markGoalsIntroSeen(userId);
  return NextResponse.json(await goalSummary(userId));
}

async function DELETE_handler(req: Request) {
  const userId = await user(req);
  if (!userId) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  await archiveGoal(userId);
  return NextResponse.json({ ok: true });
}

export const GET = route(GET_handler);
export const PUT = route(PUT_handler);
export const DELETE = route(DELETE_handler);

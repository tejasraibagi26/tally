import { route } from "@/lib/log";
import { NextResponse } from "next/server";
import { requireUserId } from "@/lib/session";
import { skipReachedGoal } from "@/lib/goals";

/** "Not now" on a reached goal: hides its buttons on web and mobile. */
async function POST_handler(req: Request) {
  let userId: string;
  try {
    userId = await requireUserId(req);
  } catch {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  await skipReachedGoal(userId);
  return NextResponse.json({ ok: true });
}

export const POST = route(POST_handler);

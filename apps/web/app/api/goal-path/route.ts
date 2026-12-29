import { route } from "@/lib/log";
import { NextResponse } from "next/server";
import { requireUserId } from "@/lib/session";
import { goalPath } from "@/lib/goalPath";

/** When the goal is reached and how that moved (lib/goalPath.ts), for the mobile app's new look. */
async function GET_handler(req: Request) {
  let userId: string;
  try {
    userId = await requireUserId(req);
  } catch {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  const { today, aim, move, months, points } = await goalPath(userId);
  return NextResponse.json({ today, aim, move, months, points });
}

export const GET = route(GET_handler);

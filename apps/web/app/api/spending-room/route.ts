import { route } from "@/lib/log";
import { NextResponse } from "next/server";
import { requireUserId } from "@/lib/session";
import { categoryMonths } from "@/lib/spendingRoom";

/** Each category's recent months and next budget (lib/spendingRoom.ts), for the mobile app's new look. */
async function GET_handler(req: Request) {
  let userId: string;
  try {
    userId = await requireUserId(req);
  } catch {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  return NextResponse.json({ rows: await categoryMonths(userId) });
}

export const GET = route(GET_handler);

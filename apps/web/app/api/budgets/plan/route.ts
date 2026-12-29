import { route } from "@/lib/log";
import { NextResponse } from "next/server";
import { z } from "zod";
import { requireUserId } from "@/lib/session";
import { categoriesUsableBy, unknownCategoryBody } from "@/lib/categoryAccess";
import { planNextMonthBudget, undoPlannedBudget } from "@/lib/budgets";
import { currentMonthFor } from "@/lib/userTimezone";
import { shiftMonth } from "@tally/core/budgetMath";

const putSchema = z.object({ categoryId: z.string().uuid(), amount: z.number().int().min(0) });
const deleteSchema = z.object({ categoryId: z.string().uuid(), previous: z.number().int().min(0).nullable(), seeded: z.boolean() });

// Next month's budget for one category ("Make this my January budget"), and its undo.
async function PUT_handler(req: Request) {
  let userId: string;
  try {
    userId = await requireUserId(req);
  } catch {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  const parsed = putSchema.safeParse(await req.json().catch(() => ({})));
  if (!parsed.success) return NextResponse.json({ error: "Invalid request" }, { status: 400 });
  if (!(await categoriesUsableBy(userId, [parsed.data.categoryId]))) return NextResponse.json(unknownCategoryBody, { status: 400 });
  return NextResponse.json(await planNextMonthBudget(userId, parsed.data.categoryId, parsed.data.amount));
}

async function DELETE_handler(req: Request) {
  let userId: string;
  try {
    userId = await requireUserId(req);
  } catch {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  const parsed = deleteSchema.safeParse(await req.json().catch(() => ({})));
  if (!parsed.success) return NextResponse.json({ error: "Invalid request" }, { status: 400 });
  const { categoryId, previous, seeded } = parsed.data;
  await undoPlannedBudget(userId, categoryId, { month: shiftMonth(await currentMonthFor(userId), 1), previous, seeded });
  return NextResponse.json({ ok: true });
}

export const PUT = route(PUT_handler);
export const DELETE = route(DELETE_handler);

-- The goal view becomes the default Overview. goal_view_at (0042) can't say
-- "turned it off" apart from "never chose", so choosing the classic pages
-- gets its own column: null means the goal view (lib/goalView.ts).
ALTER TABLE "users" ADD COLUMN IF NOT EXISTS "classic_overview_at" timestamp with time zone;
--> statement-breakpoint
-- Once this year's goal is reached, next year's can be set before January:
-- one active goal per user and deadline, instead of one per user. The goal
-- in force is the earliest whose deadline hasn't passed (lib/goals.ts).
CREATE UNIQUE INDEX IF NOT EXISTS "goals_user_deadline_idx" ON "goals" ("user_id", "deadline") WHERE "archived_at" IS NULL;
--> statement-breakpoint
DROP INDEX IF EXISTS "goals_user_active_idx";

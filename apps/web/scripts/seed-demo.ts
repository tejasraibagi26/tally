import "dotenv/config";
import { resetDemo } from "../lib/demo/resetDemo";

/** `npm run seed:demo`: creates or resets the public read-only demo (lib/demo/resetDemo.ts). */
resetDemo()
  .then(() => {
    console.log("\nDemo ready — /demo is live. Re-run this to reset it.");
    process.exit(0);
  })
  .catch((err) => {
    console.error(err instanceof Error ? err.message : err);
    process.exit(1);
  });

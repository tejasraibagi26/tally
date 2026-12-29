import { cookies } from "next/headers";
import { CALM, LOOK_COOKIE } from "@/lib/look";

/** Whether this browser turned the calm look on (lib/look.ts). Server only. */
export async function calmLook(): Promise<boolean> {
  return (await cookies()).get(LOOK_COOKIE)?.value === CALM;
}

import { useMemo } from "react";
import { useRouter as useExpoRouter, type Href } from "expo-router";
import { useCalmLook } from "@/lib/look";

/**
 * Transactions and Budgets are tabs in the classic look and pushed screens in
 * the new one (its tabs are Goal, Spending, Accounts, Plan). Screens link to
 * the tab; this sends the link to wherever the current look keeps it.
 */
export function calmPath(path: string): string {
  const [, pathname = "", rest = ""] = /^([^?#]*)(.*)$/.exec(path)!;
  const p = pathname.replace(/^\/\(tabs\)/, "");
  if (p === "/budgets") return `/all-budgets${rest}`;
  if (p === "/transactions") return `/all-transactions${rest}`;
  if (p === "/transactions/review") return `/review${rest}`;
  if (p.startsWith("/transactions/")) return `/transaction/${p.slice("/transactions/".length)}${rest}`;
  return path;
}

function calmHref(href: Href): Href {
  if (typeof href === "string") return calmPath(href) as Href;
  return { ...href, pathname: calmPath(href.pathname as string) } as Href;
}

/** expo-router's useRouter, with links that follow the look. */
export function useRouter() {
  const router = useExpoRouter();
  const calm = useCalmLook();
  return useMemo<typeof router>(
    () => (calm ? { ...router, push: (href, options) => router.push(calmHref(href), options) } : router),
    [router, calm],
  );
}

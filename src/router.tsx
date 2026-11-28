import { createRouter } from "@tanstack/react-router";
import { ErrorPage, NotFoundPage } from "@/components/status-pages";
import { routeTree } from "./routeTree.gen";

/**
 * Plain query strings (?q=photoshop&platform=linux), not TanStack's default
 * JSON encoding, so URLs stay readable and match the public API's.
 * Every search value is a string; routes validate what they accept.
 */
function parseSearch(search: string): Record<string, string> {
  return Object.fromEntries(new URLSearchParams(search));
}

function stringifySearch(search: Record<string, unknown>): string {
  const params = new URLSearchParams();
  for (const [k, v] of Object.entries(search)) {
    if (v !== undefined && v !== null && v !== "") params.set(k, String(v));
  }
  const qs = params.toString();
  return qs ? `?${qs}` : "";
}

export function getRouter() {
  return createRouter({
    routeTree,
    parseSearch,
    stringifySearch,
    defaultPreload: "intent",
    // Catalog data changes rarely; admin actions call router.invalidate().
    defaultStaleTime: 30_000,
    defaultNotFoundComponent: NotFoundPage,
    defaultErrorComponent: ErrorPage,
    scrollRestoration: true,
  });
}

declare module "@tanstack/react-router" {
  interface Register {
    router: ReturnType<typeof getRouter>;
  }
}

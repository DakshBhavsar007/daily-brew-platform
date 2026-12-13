export type AppRoute = "/" | "/store" | "/brew-buddy" | "/orderflow";

export interface NavItem {
  path: AppRoute;
  label: string;
  shortNote: string;
}

export const NAV_ITEMS: readonly NavItem[] = [
  { path: "/", label: "Overview", shortNote: "Brand & workspace" },
  { path: "/store", label: "Daily Brew Store", shortNote: "Part A" },
  { path: "/brew-buddy", label: "Brew Buddy AI", shortNote: "Part B" },
  { path: "/orderflow", label: "OrderFlow", shortNote: "Part C" },
] as const;

export function isKnownRoute(pathname: string): boolean {
  const cleaned = pathname.replace(/\/+$/, "") || "/";
  return (
    cleaned === "/" ||
    cleaned === "/store" ||
    cleaned.startsWith("/store/") ||
    cleaned === "/brew-buddy" ||
    cleaned === "/orderflow"
  );
}

export function normalizeRoute(pathname: string): AppRoute {
  const cleaned = pathname.replace(/\/+$/, "") || "/";
  if (cleaned === "/store" || cleaned.startsWith("/store/")) {
    return "/store";
  }
  if (cleaned === "/" || cleaned === "/brew-buddy" || cleaned === "/orderflow") {
    return cleaned;
  }
  return "/";
}

export function getStoreProductSlug(pathname: string): string | null {
  const cleaned = pathname.replace(/\/+$/, "");
  if (!cleaned.startsWith("/store/")) {
    return null;
  }
  const slug = cleaned.slice("/store/".length).trim();
  return slug.length > 0 ? slug : null;
}

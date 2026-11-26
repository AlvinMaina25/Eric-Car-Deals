import type { DashboardNavItem } from "@/components/layout/DashboardLayout";

export const accountNav: DashboardNavItem[] = [
  { to: "/account", label: "Overview" },
  { to: "/account/profile", label: "Profile" },
  { to: "/account/favorites", label: "Favorites" },
  { to: "/account/inquiries", label: "My Inquiries" },
  { to: "/account/reservations", label: "My Reservations" },
  { to: "/account/listings", label: "My Listings" },
];

export const adminNav: DashboardNavItem[] = [
  { to: "/admin", label: "Dashboard" },
  { to: "/admin/vehicles", label: "Vehicles" },
  { to: "/admin/inquiries", label: "Inquiries", alert: "inquiries" },
  { to: "/admin/reservations", label: "Reservations", alert: "reservations" },
  { to: "/admin/payments", label: "Payments", alert: "payments" },
];

/**
 * Accepts the `redirect` search param used by /login and only lets through
 * paths inside this site (e.g. "/admin/reservations"). Anything else
 * (full URLs, "//evil.com", missing value) is dropped.
 */
export function safeRedirectPath(value: unknown): string | undefined {
  if (typeof value !== "string") return undefined;
  if (!value.startsWith("/") || value.startsWith("//") || value.includes("\\")) return undefined;
  return value;
}

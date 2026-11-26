/**
 * Eric Car Deals — central brand configuration.
 *
 * Single source of truth for every piece of business information shown on the
 * site (name, contact details, social links, location). Import from here
 * instead of hardcoding details in components or routes.
 *
 * Anything marked TODO(client) has NOT been supplied by the client yet.
 * Do not invent values — ask the client, then replace the placeholder here.
 */

export const brand = {
  name: "Eric Car Deals",

  /** Wordmark split used by the header/auth logo: plain part + accented part. */
  wordmark: { plain: "ERIC", accent: "CAR DEALS" },

  /** Single letter shown in the small logo tile next to the wordmark. */
  monogram: "E",

  /**
   * PROPOSAL ONLY — not approved by the client. Replace once the client
   * confirms their own tagline. TODO(client): confirm or replace tagline.
   */
  tagline: "Used cars on Kangundo Road, Nairobi",

  address: {
    /** Single-line address for display. */
    full: "Along Kangundo Road, opposite Mama Lucy Hospital Junction, Nairobi, Kenya",
    street: "Along Kangundo Road, opposite Mama Lucy Hospital Junction",
    /** Road/area name for use inside sentences. */
    area: "Kangundo Road",
    city: "Nairobi",
    country: "Kenya",
    /**
     * Search text used for the map embed and directions. This is a text
     * search, so the pin is approximate.
     * TODO(client): supply the exact Google Maps pin or coordinates.
     */
    mapQuery: "Mama Lucy Hospital Junction, Kangundo Road, Nairobi, Kenya",
  },

  phones: {
    primary: { display: "0725 772 082", international: "+254725772082" },
    secondary: { display: "0795 594 635", international: "+254795594635" },
  },

  email: "ericcardeals@gmail.com",

  /** Business hours as shown on the site (footer + contact page). */
  hours: "9:00 AM – 5:00 PM",

  social: {
    instagram: "https://www.instagram.com/eric_car_deals/",
    facebook: "https://www.facebook.com/ericcardeals/",
  },

  /**
   * Public site URL. TODO(client): domain was not provided.
   * Set to the production origin, e.g. "https://<client-domain>" (https only).
   * Until a valid https:// URL is set here, canonical links, `og:url`,
   * `og:image`, the sitemap and the JSON-LD `url`/`logo` are all left out, and
   * `getSiteUrl()` falls back to the address of the page the visitor is on.
   */
  siteUrl: "https://ericcardeals.com",

  /**
   * Switches for the structured data (JSON-LD) built in `src/lib/seo.ts`.
   * Nothing here is published until the client has verified it.
   */
  seo: {
    /**
     * TODO(client): telephone was not verified for public listing. Set to
     * true only once the client confirms `phones.primary` should appear in
     * the AutoDealer structured data.
     */
    publishTelephone: false as boolean,
    /**
     * schema.org `openingHours` strings, e.g. ["Mo-Sa 08:00-18:00"].
     * An empty list means no `openingHours` is published.
     * Keep in sync with `brand.hours` above.
     */
    openingHours: ["Mo-Su 09:00-17:00"] as readonly string[],
  },

  currency: "KES",
} as const;

/** Both phone numbers in display order, handy for mapping over. */
export const brandPhones = [brand.phones.primary, brand.phones.secondary] as const;

/** `tel:` link for an international-format number. */
export function telLink(international: string): string {
  return `tel:${international}`;
}

/**
 * WhatsApp click-to-chat link for the primary number.
 * Format: https://wa.me/<number>?text=<encoded>. The number is digits only,
 * with country code and no "+" (WhatsApp requirement).
 */
export function whatsappLink(message?: string): string {
  const number = brand.phones.primary.international.replace(/\D/g, "");
  const base = `https://wa.me/${number}`;
  return message ? `${base}?text=${encodeURIComponent(message)}` : base;
}

/** Google Maps embed (no API key) for the supplied Kangundo Road location. */
export function mapEmbedUrl(): string {
  return `https://www.google.com/maps?q=${encodeURIComponent(brand.address.mapQuery)}&output=embed`;
}

/** Opens Google Maps with directions to the business. */
export function directionsUrl(): string {
  return `https://www.google.com/maps/dir/?api=1&destination=${encodeURIComponent(
    brand.address.mapQuery,
  )}`;
}

/**
 * The configured production origin ("https://example.com", no path), or
 * undefined while `brand.siteUrl` is still the TODO(client) placeholder or is
 * not a valid https:// URL with a real host. Everything that needs an absolute
 * URL goes through this so an invalid value can never leak into canonicals,
 * the sitemap or structured data.
 */
function configuredOrigin(): string | undefined {
  try {
    const url = new URL(brand.siteUrl);
    if (url.protocol !== "https:" || !url.hostname.includes(".")) return undefined;
    return url.origin;
  } catch {
    return undefined;
  }
}

/**
 * Site origin for building absolute links (e.g. in WhatsApp messages).
 * Uses `brand.siteUrl` once the client supplies a real https:// domain;
 * otherwise the current page's origin in the browser, or "" on the server.
 */
export function getSiteUrl(): string {
  const origin = configuredOrigin();
  if (origin) return origin;
  if (typeof window !== "undefined") return window.location.origin;
  return "";
}

/** True once the client has supplied a valid https:// domain in `brand.siteUrl`. */
export function hasSiteUrl(): boolean {
  return configuredOrigin() !== undefined;
}

/**
 * Canonical `<link>` for a path, e.g. canonicalLinks("/about").
 * Returns an empty list until a real domain is set in `brand.siteUrl`
 * (TODO(client): domain), because a canonical URL must be absolute and a
 * guessed one would point search engines at the wrong place.
 */
export function canonicalLinks(path: string): { rel: "canonical"; href: string }[] {
  if (!hasSiteUrl()) return [];
  return [{ rel: "canonical", href: `${getSiteUrl()}${path === "/" ? "" : path}` }];
}

/**
 * Title, description, Open Graph and Twitter tags for a page, kept in one place
 * so they cannot drift apart. `og:url` and `og:image` are only emitted once a
 * real domain exists (they must be absolute URLs).
 */
export type MetaTag =
  | { title: string }
  | { name: string; content: string }
  | { property: string; content: string };

export function pageMeta(opts: { title: string; description: string; path?: string }): MetaTag[] {
  const { title, description, path } = opts;
  const meta: MetaTag[] = [
    { title },
    { name: "description", content: description },
    { property: "og:title", content: title },
    { property: "og:description", content: description },
    { property: "og:type", content: "website" },
    { property: "og:site_name", content: brand.name },
    { property: "og:locale", content: "en_KE" },
    { name: "twitter:card", content: "summary_large_image" },
    { name: "twitter:title", content: title },
    { name: "twitter:description", content: description },
  ];
  if (hasSiteUrl()) {
    // public/og-image.png is the 1200x630 brand share image (see AGENTS.md).
    const image = `${getSiteUrl()}/og-image.png`;
    if (path !== undefined) {
      meta.push({ property: "og:url", content: `${getSiteUrl()}${path === "/" ? "" : path}` });
    }
    meta.push(
      { property: "og:image", content: image },
      { property: "og:image:width", content: "1200" },
      { property: "og:image:height", content: "630" },
      { property: "og:image:alt", content: `${brand.name} logo` },
      { name: "twitter:image", content: image },
      { name: "twitter:image:alt", content: `${brand.name} logo` },
    );
  }
  return meta;
}

/** Keeps private/auth pages (admin, account, sign-in) out of search results. */
export const noIndexMeta = { name: "robots", content: "noindex, nofollow" } as const;

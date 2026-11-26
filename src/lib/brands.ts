/**
 * Known brand spellings. Typing "mercedes benz" or "TOYOTA" is corrected to the spelling here.
 * Brands not on this list are still accepted and just get tidy capitalisation.
 */
export const BRANDS = [
  "Audi",
  "BMW",
  "BYD",
  "Daihatsu",
  "Ford",
  "Honda",
  "Hyundai",
  "Isuzu",
  "Jaguar",
  "Jeep",
  "Kia",
  "Land Rover",
  "Lexus",
  "Mazda",
  "Mercedes-Benz",
  "Mini",
  "Mitsubishi",
  "Nissan",
  "Peugeot",
  "Porsche",
  "Range Rover",
  "Renault",
  "Subaru",
  "Suzuki",
  "Tesla",
  "Toyota",
  "Volkswagen",
  "Volvo",
] as const;

/** "Mercedes Benz", "mercedes-benz" and "MERCEDES-BENZ" all become the same key. */
const keyOf = (text: string) => text.toLowerCase().replace(/[^a-z0-9]/g, "");

const byKey = new Map<string, string>(BRANDS.map((b) => [keyOf(b), b]));

/** Returns the canonical spelling of a brand, so the same brand is always stored one way. */
export function normalizeBrand(input: string): string {
  const cleaned = input.trim().replace(/\s+/g, " ");
  if (!cleaned) return "";
  const known = byKey.get(keyOf(cleaned));
  if (known) return known;
  return cleaned
    .toLowerCase()
    .replace(/(^|[\s-])([a-z])/g, (_m, sep: string, ch: string) => sep + ch.toUpperCase());
}

export const isKnownBrand = (input: string) => byKey.has(keyOf(input));

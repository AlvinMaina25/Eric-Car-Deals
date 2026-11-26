export function formatPrice(value: number) {
  return new Intl.NumberFormat("en-KE", {
    style: "currency",
    currency: "KES",
    maximumFractionDigits: 0,
  }).format(value);
}

export function formatMileage(value: number) {
  return `${new Intl.NumberFormat("en-US").format(value)} mi`;
}

export function formatDate(value: string) {
  return new Date(value).toLocaleDateString("en-US", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
}

export function vehicleName(vehicle: { year: number; make: string; model: string }) {
  return `${vehicle.year} ${vehicle.make} ${vehicle.model}`;
}

/** Financing defaults: 30% deposit, 2.5% FLAT interest per MONTH. */
export const DEFAULT_DEPOSIT_PCT = 30;
export const DEFAULT_MONTHLY_INTEREST_PCT = 2.5;

export function monthlyPayment(
  price: number,
  months = 48,
  downPct = DEFAULT_DEPOSIT_PCT / 100,
  monthlyRate = DEFAULT_MONTHLY_INTEREST_PCT / 100,
) {
  const principal = price * (1 - downPct);
  // Flat interest: charged on the original principal every month,
  // never on the reducing balance.
  const totalInterest = principal * monthlyRate * months;
  return Math.round((principal + totalInterest) / months);
}

/** Total interest paid over the whole term under flat interest. */
export function totalInterest(
  price: number,
  months = 48,
  downPct = DEFAULT_DEPOSIT_PCT / 100,
  monthlyRate = DEFAULT_MONTHLY_INTEREST_PCT / 100,
) {
  return Math.round(price * (1 - downPct) * monthlyRate * months);
}

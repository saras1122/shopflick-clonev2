/** The only money formatter on the client (AGENTS.md): Indian grouping, rupee sign, 2 decimals (F3-AC14). */
const inr = new Intl.NumberFormat("en-IN", {
  style: "currency",
  currency: "INR",
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
});

export function formatINR(amount: number): string {
  return inr.format(amount);
}

const date = new Intl.DateTimeFormat("en-IN", { day: "numeric", month: "short", year: "numeric", timeZone: "Asia/Kolkata" });

/** A business date in India, for example "9 Dec 2026". */
export function formatDate(iso: string): string {
  return date.format(new Date(iso));
}

const dateTime = new Intl.DateTimeFormat("en-IN", {
  day: "numeric",
  month: "short",
  year: "numeric",
  hour: "numeric",
  minute: "2-digit",
  timeZone: "Asia/Kolkata",
});

/** A moment in India, for example "9 Dec 2026, 3:45 pm" (order cards, F6-AC3). */
export function formatDateTime(iso: string): string {
  return dateTime.format(new Date(iso));
}

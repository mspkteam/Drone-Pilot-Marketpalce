/** Fixed hiring budget tiers for client profile (tester feedback). */
export const CLIENT_BUDGET_RANGES = [
  "$100 - $1,000",
  "$1,000 - $2,500",
  "$2,500 - $5,000",
  "$5,000 - $10,000",
  "$10,000+",
] as const;

export type ClientBudgetRange = (typeof CLIENT_BUDGET_RANGES)[number];

export function isClientBudgetRange(value: string): value is ClientBudgetRange {
  return (CLIENT_BUDGET_RANGES as readonly string[]).includes(value);
}

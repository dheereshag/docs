export function formatSalaryInr(amount: number): string {
  return `INR ${Number(amount).toLocaleString("en-IN")}`;
}

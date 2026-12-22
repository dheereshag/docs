import { format } from "date-fns";
import { ATTENTIVE_FIXED } from "./constants";
import { parseTaxhoaDate } from "@/lib/taxhoa/format";
import type { AttentiveAnnexureRow, AttentiveAnnexureValues } from "@/lib/types/attentive";

const ONES = [
  "",
  "One",
  "Two",
  "Three",
  "Four",
  "Five",
  "Six",
  "Seven",
  "Eight",
  "Nine",
  "Ten",
  "Eleven",
  "Twelve",
  "Thirteen",
  "Fourteen",
  "Fifteen",
  "Sixteen",
  "Seventeen",
  "Eighteen",
  "Nineteen",
] as const;

const TENS = [
  "",
  "",
  "Twenty",
  "Thirty",
  "Forty",
  "Fifty",
  "Sixty",
  "Seventy",
  "Eighty",
  "Ninety",
] as const;

function twoDigitWords(n: number): string {
  if (n < 20) return ONES[n] ?? "";
  const t = Math.floor(n / 10);
  const o = n % 10;
  return o > 0 ? `${TENS[t]} ${ONES[o]}` : (TENS[t] ?? "");
}

function threeDigitWords(n: number): string {
  const h = Math.floor(n / 100);
  const rem = n % 100;
  const parts: string[] = [];
  if (h > 0) parts.push(`${ONES[h]} Hundred`);
  if (rem > 0) parts.push(twoDigitWords(rem));
  return parts.join(" ");
}

export function numberToIndianWords(amount: number): string {
  const value = Math.max(0, Math.round(amount));
  if (value === 0) return "Zero";
  const parts: string[] = [];
  const crore = Math.floor(value / 10000000);
  const lakh = Math.floor((value % 10000000) / 100000);
  const thousand = Math.floor((value % 100000) / 1000);
  const rest = value % 1000;
  if (crore > 0) parts.push(`${numberToIndianWords(crore)} Crore`);
  if (lakh > 0) parts.push(`${twoDigitWords(lakh)} Lakh`);
  if (thousand > 0) parts.push(`${twoDigitWords(thousand)} Thousand`);
  if (rest > 0) parts.push(threeDigitWords(rest));
  return parts.join(" ");
}

export function formatIndianNumber(value: number): string {
  return Math.round(value).toLocaleString("en-IN");
}

export function formatAttentiveOfferDate(raw: string): string {
  const parsed = parseTaxhoaDate(raw);
  return parsed ? format(parsed, "dd-MMM-yyyy") : raw;
}

export function getOrdinalSuffix(day: number): string {
  if (day % 100 >= 11 && day % 100 <= 13) return "th";
  if (day % 10 === 1) return "st";
  if (day % 10 === 2) return "nd";
  if (day % 10 === 3) return "rd";
  return "th";
}

export function splitAttentiveJoiningDate(raw: string): {
  day: string;
  suffix: string;
  monthYear: string;
  plain: string;
} {
  const parsed = parseTaxhoaDate(raw);
  if (!parsed) return { day: raw, suffix: "", monthYear: "", plain: raw };
  const d = parsed.getDate();
  const suffix = getOrdinalSuffix(d);
  const monthYear = format(parsed, "MMMM yyyy");
  return { day: String(d), suffix, monthYear, plain: `${d}${suffix} ${monthYear}` };
}

export function formatAttentiveJoiningDate(raw: string): string {
  return splitAttentiveJoiningDate(raw).plain;
}

export function computeAttentiveAnnexure(params: {
  annualFixedCtc: number;
  performanceBonus: number;
  flexiMealInr: number;
  flexiFuelInr: number;
  flexiGiftInr: number;
}): AttentiveAnnexureValues {
  const { annualFixedCtc, performanceBonus, flexiMealInr, flexiFuelInr, flexiGiftInr } = params;
  const basicAnnual = Math.round(annualFixedCtc * 0.5);
  const hraAnnual = Math.round(basicAnnual * 0.5);
  const statutoryBonusAnnual = Math.round(basicAnnual * 0.0833);
  const employerPfAnnual = ATTENTIVE_FIXED.employerPfAnnual;
  const gratuityAnnual = Math.round((basicAnnual * 15) / (26 * 12));
  const totalRetiralAnnual = employerPfAnnual + gratuityAnnual;
  const totalGrossAnnual = annualFixedCtc - totalRetiralAnnual;
  const totalFbwAnnual = flexiMealInr + flexiFuelInr + flexiGiftInr;
  const grossAnnual = totalGrossAnnual - totalFbwAnnual;
  const otherAnnual = grossAnnual - basicAnnual - hraAnnual - statutoryBonusAnnual;

  const basicMonthly = Math.round(basicAnnual / 12);
  const hraMonthly = Math.round(hraAnnual / 12);
  const statutoryBonusMonthly = Math.round(statutoryBonusAnnual / 12);
  const otherMonthly = Math.round(otherAnnual / 12);
  const grossMonthly = basicMonthly + hraMonthly + statutoryBonusMonthly + otherMonthly;
  const mealMonthly = Math.round(flexiMealInr / 12);
  const fuelMonthly = Math.round(flexiFuelInr / 12);
  const giftMonthly = Math.round(flexiGiftInr / 12);
  const totalFbwMonthly = mealMonthly + fuelMonthly + giftMonthly;
  const totalGrossMonthly = grossMonthly + totalFbwMonthly;
  const pfMonthly = Math.round(employerPfAnnual / 12);
  const gratuityMonthly = Math.round(gratuityAnnual / 12);
  const totalRetiralMonthly = pfMonthly + gratuityMonthly;

  return {
    basicSalary: { annual: basicAnnual, monthly: basicMonthly },
    houseRentAllowance: { annual: hraAnnual, monthly: hraMonthly },
    statutoryBonus: { annual: statutoryBonusAnnual, monthly: statutoryBonusMonthly },
    otherAllowance: { annual: otherAnnual, monthly: otherMonthly },
    grossCompensation: { annual: grossAnnual, monthly: grossMonthly },
    flexiMeal: { annual: flexiMealInr, monthly: mealMonthly },
    flexiFuel: { annual: flexiFuelInr, monthly: fuelMonthly },
    flexiGift: { annual: flexiGiftInr, monthly: giftMonthly },
    totalFbw: { annual: totalFbwAnnual, monthly: totalFbwMonthly },
    totalGrossCompensation: { annual: totalGrossAnnual, monthly: totalGrossMonthly },
    employerPf: { annual: employerPfAnnual, monthly: pfMonthly },
    gratuity: { annual: gratuityAnnual, monthly: gratuityMonthly },
    totalRetiral: { annual: totalRetiralAnnual, monthly: totalRetiralMonthly },
    fixedCtc: { annual: annualFixedCtc, monthly: totalGrossMonthly + totalRetiralMonthly },
    performanceVariable: { annual: performanceBonus, monthly: null },
    totalCompensation: { annual: annualFixedCtc + performanceBonus, monthly: null },
  };
}

export function buildAttentiveAnnexureRows(a: AttentiveAnnexureValues): AttentiveAnnexureRow[] {
  return [
    { label: "Salary Components", annual: null, monthly: null, variant: "header" },
    { label: "Basic Salary", ...a.basicSalary, variant: "row" },
    { label: "House Rent Allowance", ...a.houseRentAllowance, variant: "row" },
    { label: "Statutory Bonus", ...a.statutoryBonus, variant: "row" },
    { label: "Other Allowance", ...a.otherAllowance, variant: "row" },
    { label: "Gross Compensation", ...a.grossCompensation, variant: "total" },
    { label: "*Flexi Benefit Wallets", annual: null, monthly: null, variant: "section" },
    { label: "Meal", ...a.flexiMeal, variant: "row" },
    { label: "Fuel", ...a.flexiFuel, variant: "row" },
    { label: "Gift", ...a.flexiGift, variant: "row" },
    { label: "Total FBW", ...a.totalFbw, variant: "subtotal" },
    { label: "Total Gross Compensation", ...a.totalGrossCompensation, variant: "total" },
    { label: "Employer's Contribution to Provident Fund", ...a.employerPf, variant: "row" },
    { label: "Gratuity", ...a.gratuity, variant: "row" },
    { label: "Long Term Benefits (Total Retiral)", ...a.totalRetiral, variant: "subtotal" },
    { label: "Fixed CTC", ...a.fixedCtc, variant: "total" },
    { label: "Performance Variable", ...a.performanceVariable, variant: "row" },
    { label: "Total Compensation", ...a.totalCompensation, variant: "total" },
  ];
}

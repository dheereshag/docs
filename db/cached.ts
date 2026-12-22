import { cache } from "react";
import { getAttentiveData } from "@/db/attentive/queries";
import { getAllBanks, getBankBySlug } from "@/db/bank/queries";
import { getAllCandidates, getCandidatesWithUsage } from "@/db/candidates/queries";
import { getInvoicesData } from "@/db/invoice/queries";
import { getTaxhoaData } from "@/db/taxhoa/queries";

export const getCachedAllCandidates = cache(() => getAllCandidates());
export const getCachedCandidatesWithUsage = cache(() => getCandidatesWithUsage());
export const getCachedTaxhoaData = cache(() => getTaxhoaData());
export const getCachedAttentiveData = cache(() => getAttentiveData());
export const getCachedInvoicesData = cache(() => getInvoicesData());
export const getCachedAllBanks = cache(() => getAllBanks());
export const getCachedBankBySlug = cache((slug: string) => getBankBySlug(slug));

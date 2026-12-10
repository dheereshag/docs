"use client";

import { create } from "zustand";
import { createJSONStorage, persist } from "zustand/middleware";

interface InvoiceUiState {
  selectedInvoiceIndex: number;
  setSelectedInvoiceIndex: (index: number) => void;
}

export const useInvoiceUiStore = create<InvoiceUiState>()(
  persist(
    (set) => ({
      selectedInvoiceIndex: 0,
      setSelectedInvoiceIndex: (selectedInvoiceIndex) => set({ selectedInvoiceIndex }),
    }),
    {
      name: "docs-invoice-ui",
      version: 1,
      storage: createJSONStorage(() => localStorage),
      skipHydration: true,
    },
  ),
);

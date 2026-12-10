"use client";

import { create } from "zustand";
import { createJSONStorage, persist } from "zustand/middleware";

export type TaxhoaLetterTab = "offer" | "experience" | "relieving";
export type TaxhoaPreviewZoom = "fit" | 0.75 | 0.9 | 1 | 1.25;

interface TaxhoaUiState {
  activeTaxhoaTab: TaxhoaLetterTab;
  previewZoom: TaxhoaPreviewZoom;
  setActiveTaxhoaTab: (tab: TaxhoaLetterTab) => void;
  setPreviewZoom: (zoom: TaxhoaPreviewZoom) => void;
}

export const useTaxhoaUiStore = create<TaxhoaUiState>()(
  persist(
    (set) => ({
      activeTaxhoaTab: "offer",
      previewZoom: "fit",
      setActiveTaxhoaTab: (activeTaxhoaTab) => set({ activeTaxhoaTab }),
      setPreviewZoom: (previewZoom) => set({ previewZoom }),
    }),
    {
      name: "docs-taxhoa-ui",
      version: 1,
      storage: createJSONStorage(() => localStorage),
      skipHydration: true,
    },
  ),
);

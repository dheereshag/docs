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
      version: 2,
      storage: createJSONStorage(() => localStorage),
      skipHydration: true,
      // Only the tab is persisted: a restored zoom would resize the preview after first paint.
      partialize: (state) => ({ activeTaxhoaTab: state.activeTaxhoaTab }),
      migrate: (persisted) => {
        const tab = (persisted as Partial<TaxhoaUiState> | null)?.activeTaxhoaTab;
        return { activeTaxhoaTab: tab ?? "offer" };
      },
    },
  ),
);

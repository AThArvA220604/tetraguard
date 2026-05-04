import { create } from "zustand";
import { persist } from "zustand/middleware";

interface UiState {
  sidebarCollapsed: boolean;
  commandPaletteOpen: boolean;
  toggleSidebar: () => void;
  setSidebar: (collapsed: boolean) => void;
  setCommandPalette: (open: boolean) => void;
}

export const useUiStore = create<UiState>()(
  persist(
    (set) => ({
      sidebarCollapsed: false,
      commandPaletteOpen: false,
      toggleSidebar: () => set((s) => ({ sidebarCollapsed: !s.sidebarCollapsed })),
      setSidebar: (collapsed) => set({ sidebarCollapsed: collapsed }),
      setCommandPalette: (open) => set({ commandPaletteOpen: open }),
    }),
    { name: "tg_ui", partialize: (s) => ({ sidebarCollapsed: s.sidebarCollapsed }) }
  )
);

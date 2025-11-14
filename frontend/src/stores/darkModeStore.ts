import { create } from 'zustand'
import { persist } from 'zustand/middleware'

interface DarkModeState {
  isDarkMode: boolean
  toggleDarkMode: () => void
  setDarkMode: (enabled: boolean) => void
}

export const useDarkModeStore = create<DarkModeState>()(
  persist(
    (set) => ({
      isDarkMode: false,
      toggleDarkMode: () => set((state) => ({ isDarkMode: !state.isDarkMode })),
      setDarkMode: (enabled: boolean) => set({ isDarkMode: enabled }),
    }),
    {
      name: 'dark-mode-storage',
    }
  )
)

import { create } from 'zustand'
import { persist } from 'zustand/middleware'

interface User {
  id: string
  email: string
  userName: string
}

interface AuthState {
  user: User | null
  apiToken: string | null
  isAuthenticated: boolean
  isLoading: boolean
  login: (user: User, apiToken: string) => void
  logout: () => void
  setLoading: (loading: boolean) => void
}

export const useAuthStore = create<AuthState>()(
  persist(
    (set) => ({
      user: null,
      apiToken: null,
      isAuthenticated: false,
      isLoading: false,
      
      login: (user: User, apiToken: string) => {
        set({
          user,
          apiToken,
          isAuthenticated: true,
          isLoading: false,
        })
      },
      
      logout: () => {
        set({
          user: null,
          apiToken: null,
          isAuthenticated: false,
          isLoading: false,
        })
      },
      
      setLoading: (loading: boolean) => {
        set({ isLoading: loading })
      },
    }),
    {
      name: 'auth-storage',
      partialize: (state) => ({
        user: state.user,
        apiToken: state.apiToken,
        isAuthenticated: state.isAuthenticated,
      }),
    }
  )
)

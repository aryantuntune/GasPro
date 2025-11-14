import React, { createContext, useContext, useEffect } from 'react'
import { useAuthStore } from '@/stores/authStore'

interface AuthContextType {
  user: any
  isAuthenticated: boolean
  isLoading: boolean
  login: (companyCode: string, phoneOrEmail: string, password: string) => Promise<void>
  logout: () => Promise<void>
  signup: (email: string, password: string, userName: string) => Promise<void>
}

const AuthContext = createContext<AuthContextType | undefined>(undefined)

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:3000/api/v1'

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const { user, isAuthenticated, isLoading, apiToken, login: storeLogin, logout: storeLogout, setLoading } = useAuthStore()

  useEffect(() => {
    // Zustand persist middleware already restores the state
    // We just need to verify the token is still valid if user is authenticated
    const checkAuth = async () => {
      if (isAuthenticated && apiToken && user) {
        try {
          // Verify token is still valid by making a test request to profile endpoint
          const response = await fetch(`${API_URL}/auth/profile`, {
            headers: {
              'Authorization': `Bearer ${apiToken}`
            }
          })

          if (!response.ok) {
            // Token invalid, logout
            console.warn('Token expired or invalid, logging out')
            storeLogout()
          }
          // If token is valid, user state is already restored from storage
        } catch (error) {
          console.error('Auth check error:', error)
          // On error, keep the user logged in (network might be down)
          // The API calls will handle authentication errors
        }
      }
      setLoading(false)
    }

    checkAuth()
  }, []) // Only run once on mount

  const login = async (companyCode: string, phoneOrEmail: string, password: string) => {
    try {
      setLoading(true)

      const response = await fetch(`${API_URL}/auth/login`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ companyCode, phoneOrEmail, password }),
      })

      if (!response.ok) {
        const error = await response.json()
        throw new Error(error.error?.message || 'Login failed')
      }

      const data = await response.json()

      // Update store (Zustand persist will handle localStorage automatically)
      storeLogin(data.data.user, data.data.apiToken)

      setLoading(false)
    } catch (error) {
      console.error('Login failed:', error)
      setLoading(false)
      throw error
    }
  }

  const logout = async () => {
    try {
      // Zustand persist will handle clearing localStorage automatically
      storeLogout()
    } catch (error) {
      console.error('Logout failed:', error)
      throw error
    }
  }

  const signup = async (email: string, password: string, userName: string) => {
    try {
      setLoading(true)

      const response = await fetch(`${API_URL}/auth/register`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ email, password, userName }),
      })

      if (!response.ok) {
        const error = await response.json()
        throw new Error(error.error?.message || 'Signup failed')
      }

      const data = await response.json()

      // Update store (Zustand persist will handle localStorage automatically)
      storeLogin(data.data.user, data.data.apiToken)

      setLoading(false)
    } catch (error) {
      console.error('Signup failed:', error)
      setLoading(false)
      throw error
    }
  }

  return (
    <AuthContext.Provider value={{
      user,
      isAuthenticated,
      isLoading,
      login,
      logout,
      signup,
    }}>
      {children}
    </AuthContext.Provider>
  )
}

export function useAuth() {
  const context = useContext(AuthContext)
  if (context === undefined) {
    throw new Error('useAuth must be used within an AuthProvider')
  }
  return context
}

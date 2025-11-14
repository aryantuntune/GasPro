import React, { createContext, useContext, useEffect } from 'react'
import { useCompanyStore } from '@/stores/companyStore'
import { useAuth } from './AuthContext'
import api from '@/lib/api'

interface CompanyContextType {
  companies: any[]
  selectedCompany: any | null
  isLoading: boolean
  loadCompanies: () => Promise<void>
  selectCompany: (company: any) => void
  createCompany: (companyData: any) => Promise<any>
  updateCompany: (companyId: string, updates: any) => Promise<void>
}

const CompanyContext = createContext<CompanyContextType | undefined>(undefined)

export function CompanyProvider({ children }: { children: React.ReactNode }) {
  const { isAuthenticated } = useAuth()
  const {
    companies,
    selectedCompany,
    isLoading,
    setCompanies,
    setSelectedCompany,
    setLoading,
    addCompany,
    updateCompany: updateCompanyStore,
  } = useCompanyStore()

  useEffect(() => {
    if (isAuthenticated) {
      loadCompanies()
    }
  }, [isAuthenticated])

  const loadCompanies = async () => {
    try {
      setLoading(true)
      const response = await api.get('/companies')
      if (response.ok) {
        const result = await response.json()
        setCompanies(result.data || [])
      } else {
        console.error('Failed to load companies:', response.status, response.statusText)
        setCompanies([])
      }
    } catch (error) {
      console.error('Failed to load companies:', error)
      setCompanies([])
    } finally {
      setLoading(false)
    }
  }

  const selectCompany = (company: any) => {
    setSelectedCompany(company)
  }

  const createCompany = async (companyData: any) => {
    try {
      setLoading(true)
      const response = await api.post('/companies', companyData)
      const result = await response.json()
      const newCompany = result.data
      addCompany(newCompany)
      return newCompany
    } catch (error) {
      console.error('Failed to create company:', error)
      throw error
    } finally {
      setLoading(false)
    }
  }

  const updateCompany = async (companyId: string, updates: any) => {
    try {
      setLoading(true)
      await api.put(`/companies/${companyId}`, updates)
      updateCompanyStore(companyId, updates)
    } catch (error) {
      console.error('Failed to update company:', error)
      throw error
    } finally {
      setLoading(false)
    }
  }

  return (
    <CompanyContext.Provider value={{
      companies,
      selectedCompany,
      isLoading,
      loadCompanies,
      selectCompany,
      createCompany,
      updateCompany,
    }}>
      {children}
    </CompanyContext.Provider>
  )
}

export function useCompany() {
  const context = useContext(CompanyContext)
  if (context === undefined) {
    throw new Error('useCompany must be used within a CompanyProvider')
  }
  return context
}

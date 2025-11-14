import { create } from 'zustand'
import { persist } from 'zustand/middleware'

interface Company {
  id: string
  companyName: string
  address: string
  state: string
  country: string
  gstin?: string
  financialYearStart: string
  booksBeginningFrom: string
  ownerId: string
  baseCurrencyId: string
  stockValuationMethod: 'FIFO' | 'WeightedAverage'
  members: Array<{
    userId: string
    roleId: string
  }>
}

interface CompanyState {
  companies: Company[]
  selectedCompany: Company | null
  isLoading: boolean
  setCompanies: (companies: Company[]) => void
  setSelectedCompany: (company: Company | null) => void
  setLoading: (loading: boolean) => void
  addCompany: (company: Company) => void
  updateCompany: (companyId: string, updates: Partial<Company>) => void
}

export const useCompanyStore = create<CompanyState>()(
  persist(
    (set) => {
      const normalizeDate = (value: unknown): string => {
        if (!value) {
          return '';
        }

        if (typeof value === 'string') {
          return value;
        }

        if (value instanceof Date) {
          return value.toISOString().split('T')[0];
        }

        if (typeof value === 'object' && value !== null) {
          if ('toDate' in value && typeof (value as { toDate: () => Date }).toDate === 'function') {
            return (value as { toDate: () => Date }).toDate().toISOString().split('T')[0];
          }

          if ('_seconds' in value && typeof (value as { _seconds: number })._seconds === 'number') {
            const seconds = (value as { _seconds: number })._seconds;
            const nanoseconds = (value as { _nanoseconds?: number })._nanoseconds ?? 0;
            const date = new Date(seconds * 1000 + nanoseconds / 1_000_000);
            return date.toISOString().split('T')[0];
          }
        }

        return String(value);
      };

      const normalizeCompany = (company: Company): Company => ({
        ...company,
        financialYearStart: company.financialYearStart ? normalizeDate(company.financialYearStart) : '',
        booksBeginningFrom: company.booksBeginningFrom ? normalizeDate(company.booksBeginningFrom) : ''
      });

      const setState = (updater: (state: CompanyState) => CompanyState | Partial<CompanyState>) => {
        set((state) => {
          const result = updater(state);
          return {
            ...state,
            ...result
          };
        });
      };

      return {
      companies: [],
      selectedCompany: null,
      isLoading: false,
        
        setCompanies: (companies: Company[]) => {
          setState(() => ({ companies: companies.map(normalizeCompany) }));
        },
        
        setSelectedCompany: (company: Company | null) => {
          setState(() => ({ selectedCompany: company ? normalizeCompany(company) : null }));
        },
        
        setLoading: (loading: boolean) => {
          setState(() => ({ isLoading: loading }));
        },
        
        addCompany: (company: Company) => {
          setState((state) => ({
            companies: [...state.companies, normalizeCompany(company)]
          }));
        },
        
        updateCompany: (companyId: string, updates: Partial<Company>) => {
          setState((state) => {
            const sanitizeUpdates = (base: Company): Company => {
              const next: Company = { ...base };

              if (updates.companyName !== undefined) {
                next.companyName = updates.companyName;
              }
              if (updates.address !== undefined) {
                next.address = updates.address;
              }
              if (updates.state !== undefined) {
                next.state = updates.state;
              }
              if (updates.country !== undefined) {
                next.country = updates.country;
              }
              if (updates.gstin !== undefined) {
                next.gstin = updates.gstin;
              }
              if (updates.baseCurrencyId !== undefined) {
                next.baseCurrencyId = updates.baseCurrencyId;
              }
              if (updates.stockValuationMethod !== undefined) {
                next.stockValuationMethod = updates.stockValuationMethod;
              }
              if (updates.members !== undefined) {
                next.members = updates.members;
              }
              if (updates.financialYearStart !== undefined) {
                next.financialYearStart = normalizeDate(updates.financialYearStart);
              }
              if (updates.booksBeginningFrom !== undefined) {
                next.booksBeginningFrom = normalizeDate(updates.booksBeginningFrom);
              }

              return normalizeCompany(next);
            };

            return {
              companies: state.companies.map(company =>
                company.id === companyId ? sanitizeUpdates(company) : company
              ),
              selectedCompany: state.selectedCompany?.id === companyId
                ? sanitizeUpdates(state.selectedCompany)
                : state.selectedCompany
            };
          });
        },
      };
    },
    {
      name: 'company-storage',
      version: 1,
      partialize: (state) => ({
        companies: state.companies,
        selectedCompany: state.selectedCompany,
      }),
      migrate: (persistedState, version) => {
        if (!persistedState) {
          return persistedState;
        }

        // Clear cache if we detect Firestore timestamps
        if (version < 1) {
          // Clear localStorage to remove any cached Firestore timestamps
          localStorage.removeItem('company-storage');
          return {
            companies: [],
            selectedCompany: null,
            isLoading: false
          };
        }

        const normalizeDate = (value: unknown): string => {
          if (!value) {
            return '';
          }
          if (typeof value === 'string') {
            return value;
          }
          if (value instanceof Date) {
            return value.toISOString().split('T')[0];
          }
          if (typeof value === 'object' && value !== null) {
            if ('toDate' in value && typeof (value as { toDate: () => Date }).toDate === 'function') {
              return (value as { toDate: () => Date }).toDate().toISOString().split('T')[0];
            }
            if ('_seconds' in value && typeof (value as { _seconds: number })._seconds === 'number') {
              const seconds = (value as { _seconds: number })._seconds;
              const nanoseconds = (value as { _nanoseconds?: number })._nanoseconds ?? 0;
              const date = new Date(seconds * 1000 + nanoseconds / 1_000_000);
              return date.toISOString().split('T')[0];
            }
          }
          return String(value);
        };

        const normalizeCompany = (company: Company): Company => ({
          ...company,
          financialYearStart: normalizeDate(company.financialYearStart),
          booksBeginningFrom: normalizeDate(company.booksBeginningFrom)
        });

        return {
          ...persistedState,
          companies: Array.isArray((persistedState as any).companies)
            ? (persistedState as any).companies.map((company: Company) => normalizeCompany(company))
            : [],
          selectedCompany: (persistedState as any).selectedCompany
            ? normalizeCompany((persistedState as any).selectedCompany)
            : null
        } as CompanyState;
      }
    }
  )
)

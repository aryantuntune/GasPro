import { Routes, Route, Navigate } from 'react-router-dom'
import { Toaster } from '@/components/ui/toaster'
import { AuthProvider } from '@/contexts/AuthContext'
import { CompanyProvider } from '@/contexts/CompanyContext'
import { DarkModeProvider } from '@/contexts/DarkModeContext'
import ProtectedRoute from '@/components/ProtectedRoute'
import Layout from '@/components/Layout'
import LoginPage from '@/pages/LoginPage'
import CompanySelectionPage from '@/pages/CompanySelectionPage'
import DashboardPage from '@/pages/DashboardPage'
import DailyTransactionsPage from '@/pages/DailyTransactionsPage'
import VoucherEntryPage from '@/pages/VoucherEntryPage'
import ReportsPage from '@/pages/ReportsPage'
import CompanySettingsPage from '@/pages/CompanySettingsPage'
import ParametersPage from '@/pages/settings/ParametersPage'
import MastersLayout from '@/components/layouts/MastersLayout'
import AccountMasterPage from '@/pages/masters/AccountMasterPage'
import CategoryMasterPage from '@/pages/masters/CategoryMasterPage'
import SubCategoryMasterPage from '@/pages/masters/SubCategoryMasterPage'
import ProductMasterPage from '@/pages/masters/ProductMasterPage'
import ManufacturerMasterPage from '@/pages/masters/ManufacturerMasterPage'
import ConsumerMasterPage from '@/pages/masters/ConsumerMasterPage'
import ConsumerImportPage from '@/pages/masters/ConsumerImportPage'
import DeliveryManMasterPage from '@/pages/masters/DeliveryManMasterPage'
import AgentMasterPage from '@/pages/masters/AgentMasterPage'
import VehicleMasterPage from '@/pages/masters/VehicleMasterPage'
import MechanicMasterPage from '@/pages/masters/MechanicMasterPage'
import StaffMasterUserManagement from '@/pages/masters/StaffMasterUserManagement'
import AreaMasterPage from '@/pages/masters/AreaMasterPage'
import ParameterMasterPage from '@/pages/masters/ParameterMasterPage'
import DailyProcessPage from '@/pages/admin/DailyProcessPage'
import DeliveryPage from '@/pages/transactions/DeliveryPage'
import SubscriptionVoucherPage from '@/pages/transactions/SubscriptionVoucherPage'

function App() {
  return (
    <DarkModeProvider>
      <AuthProvider>
        <CompanyProvider>
          <div className="min-h-screen bg-background">
            <Routes>
              {/* Public routes */}
              <Route path="/login" element={<LoginPage />} />
              
              {/* Protected routes */}
              <Route path="/" element={
                <ProtectedRoute>
                  <Layout />
                </ProtectedRoute>
              }>
                <Route index element={<CompanySelectionPage />} />
                <Route path="dashboard" element={<DashboardPage />} />
                <Route path="transactions" element={<DailyTransactionsPage />} />
                <Route path="transactions/delivery" element={<DeliveryPage />} />
                <Route path="subscription-voucher" element={<SubscriptionVoucherPage />} />
                <Route path="voucher-entry" element={<VoucherEntryPage />} />
                <Route path="reports" element={<ReportsPage />} />
                <Route path="settings" element={<CompanySettingsPage />} />
                <Route path="settings/parameters" element={<ParametersPage />} />
                <Route path="admin/daily-process" element={<DailyProcessPage />} />

                {/* Masters nested routes */}
                <Route path="masters" element={<MastersLayout />}>
                  <Route index element={<Navigate to="account" replace />} />
                  <Route path="account" element={<AccountMasterPage />} />
                  <Route path="categories" element={<CategoryMasterPage />} />
                  <Route path="sub-categories" element={<SubCategoryMasterPage />} />
                  <Route path="products" element={<ProductMasterPage />} />
                  <Route path="manufacturers" element={<ManufacturerMasterPage />} />
                  <Route path="consumers" element={<ConsumerMasterPage />} />
                  <Route path="consumers/import" element={<ConsumerImportPage />} />
                  <Route path="delivery-men" element={<DeliveryManMasterPage />} />
                  <Route path="agents" element={<AgentMasterPage />} />
                  <Route path="vehicles" element={<VehicleMasterPage />} />
                  <Route path="mechanics" element={<MechanicMasterPage />} />
                  <Route path="staff" element={<StaffMasterUserManagement />} />
                  <Route path="areas" element={<AreaMasterPage />} />
                  <Route path="parameters" element={<ParameterMasterPage />} />
                </Route>
              </Route>
            </Routes>
            <Toaster />
          </div>
        </CompanyProvider>
      </AuthProvider>
    </DarkModeProvider>
  )
}

export default App

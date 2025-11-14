import { NavLink } from 'react-router-dom'
import {
  Home,
  FileText,
  BarChart3,
  Settings,
  Building2,
  DollarSign,
  Database
} from 'lucide-react'
import { useCompany } from '@/contexts/CompanyContext'

export default function Sidebar() {
  const { selectedCompany } = useCompany()

  const navigation = [
    { name: 'Dashboard', href: '/dashboard', icon: Home },
    { name: 'Daily Transactions', href: '/transactions', icon: DollarSign },
    { name: 'Voucher Entry', href: '/voucher-entry', icon: FileText },
    { name: 'Masters', href: '/masters', icon: Database },
    { name: 'Reports', href: '/reports', icon: BarChart3 },
    { name: 'Settings', href: '/settings', icon: Settings },
  ]

  return (
    <div className="w-64 bg-card border-r border-border">
      <div className="p-6">
        <div className="flex items-center space-x-2">
          <Building2 className="h-8 w-8 text-primary" />
          <h1 className="text-xl font-bold">Tally Clone</h1>
        </div>
        {selectedCompany && (
          <div className="mt-4 p-3 bg-muted rounded-lg">
            <p className="text-sm font-medium">{selectedCompany.companyName}</p>
            <p className="text-xs text-muted-foreground">{selectedCompany.state}, {selectedCompany.country}</p>
          </div>
        )}
      </div>
      
      <nav className="px-4 pb-4">
        <ul className="space-y-2">
          {navigation.map((item) => (
            <li key={item.name}>
              <NavLink
                to={item.href}
                className={({ isActive }) =>
                  `flex items-center space-x-3 px-3 py-2 rounded-md text-sm font-medium transition-colors ${
                    isActive
                      ? 'bg-primary text-primary-foreground'
                      : 'text-muted-foreground hover:text-foreground hover:bg-muted'
                  }`
                }
              >
                <item.icon className="h-4 w-4" />
                <span>{item.name}</span>
              </NavLink>
            </li>
          ))}
        </ul>
      </nav>
    </div>
  )
}

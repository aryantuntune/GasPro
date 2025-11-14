import { useAuth } from '@/contexts/AuthContext'
import { useCompany } from '@/contexts/CompanyContext'
import { Button } from '@/components/ui/button'
import { DarkModeToggle } from '@/components/ui/DarkModeToggle'
import { LogOut, User } from 'lucide-react'

export default function Header() {
  const { user, logout } = useAuth()
  const { selectedCompany } = useCompany()

  const handleLogout = async () => {
    try {
      await logout()
    } catch (error) {
      console.error('Logout failed:', error)
    }
  }

  return (
    <header className="border-b border-border bg-card px-6 py-4">
      <div className="flex items-center justify-between">
        <div className="flex items-center space-x-4">
          <h1 className="text-xl font-semibold">
            {selectedCompany ? selectedCompany.companyName : 'Tally Clone'}
          </h1>
        </div>
        
        <div className="flex items-center space-x-4">
          <DarkModeToggle />
          
          <div className="flex items-center space-x-2 text-sm text-muted-foreground">
            <User className="h-4 w-4" />
            <span>{user?.userName || user?.email}</span>
          </div>
          
          <Button variant="outline" size="sm" onClick={handleLogout}>
            <LogOut className="h-4 w-4 mr-2" />
            Logout
          </Button>
        </div>
      </div>
    </header>
  )
}

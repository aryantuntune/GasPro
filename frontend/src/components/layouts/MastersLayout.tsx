import { NavLink, Outlet } from 'react-router-dom'
// Fallback if scroll-area not available; use div with overflow-auto
import { Card } from '@/components/ui/card'
import { Database, Building2, Package, Users, Truck, UserCheck, Car, Wrench, Briefcase, MapPin, FolderTree, Layers, Settings } from 'lucide-react'

const links = [
  { to: 'account', label: 'Account Master', icon: Building2 },
  { to: 'categories', label: 'Category Master', icon: FolderTree },
  { to: 'sub-categories', label: 'Sub-Category Master', icon: Layers },
  { to: 'products', label: 'Product Master', icon: Package },
  { to: 'manufacturers', label: 'Manufacturer Master', icon: Building2 },
  { to: 'consumers', label: 'Consumer Master', icon: Users },
  { to: 'delivery-men', label: 'Delivery Man Master', icon: Truck },
  { to: 'agents', label: 'Agents Master', icon: UserCheck },
  { to: 'vehicles', label: 'Vehicle Master', icon: Car },
  { to: 'mechanics', label: 'Mechanics Master', icon: Wrench },
  { to: 'staff', label: 'Staff Master', icon: Briefcase },
  { to: 'areas', label: 'Area Master', icon: MapPin },
  { to: 'parameters', label: 'Parameter Master', icon: Settings }
]

export default function MastersLayout() {
  return (
    <div className="flex h-full">
      <aside className="w-64 border-r border-border bg-card">
        <div className="p-4 flex items-center space-x-2">
          <Database className="h-5 w-5 text-primary" />
          <span className="font-semibold">Masters</span>
        </div>
        <div className="h-[calc(100vh-64px)] overflow-auto">
          <nav className="px-2 pb-4">
            <ul className="space-y-1">
              {links.map((l) => (
                <li key={l.to}>
                  <NavLink
                    to={l.to}
                    className={({ isActive }) =>
                      `flex items-center space-x-3 px-3 py-2 rounded-md text-sm font-medium transition-colors ${
                        isActive
                          ? 'bg-primary text-primary-foreground'
                          : 'text-muted-foreground hover:text-foreground hover:bg-muted'
                      }`
                    }
                  >
                    <l.icon className="h-4 w-4" />
                    <span>{l.label}</span>
                  </NavLink>
                </li>
              ))}
            </ul>
          </nav>
        </div>
      </aside>
      <main className="flex-1 p-4">
        <Card className="p-4">
          <Outlet />
        </Card>
      </main>
    </div>
  )
}

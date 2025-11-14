import { Button } from '@/components/ui/button'
import { useDarkMode } from '@/contexts/DarkModeContext'
import { Moon, Sun } from 'lucide-react'

export function DarkModeToggle() {
  const { isDarkMode, toggleDarkMode } = useDarkMode()

  return (
    <Button
      variant="outline"
      size="icon"
      onClick={toggleDarkMode}
      className="relative transition-all duration-300 hover:scale-105"
      aria-label={isDarkMode ? 'Switch to light mode' : 'Switch to dark mode'}
    >
      <Sun className="h-5 w-5 transition-all duration-300 absolute opacity-0 dark:opacity-100 dark:rotate-0 rotate-90" />
      <Moon className="h-5 w-5 transition-all duration-300 absolute opacity-100 dark:opacity-0 dark:-rotate-90 rotate-0" />
    </Button>
  )
}

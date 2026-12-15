import { Moon, Sun } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { useTheme } from '../context/useTheme'

export default function ThemeToggle({ className }) {
  const { dark, toggle, lastLight } = useTheme()
  const label = dark ? (lastLight === 'palet' ? 'Pakai tema palet hijau' : 'Pakai tema terang') : 'Pakai tema gelap'

  return (
    <Button
      type="button"
      variant="ghost"
      size="icon"
      aria-label={label}
      title={label}
      onClick={toggle}
      className={className}
    >
      {dark ? <Sun /> : <Moon />}
    </Button>
  )
}

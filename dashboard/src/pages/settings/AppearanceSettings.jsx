import { useState } from 'react'
import { toast } from 'sonner'
import { Label } from '@/components/ui/label'
import { RadioGroup, RadioGroupItem } from '@/components/ui/radio-group'
import { cn } from 'cn'
import { FONTS } from '../../context/fonts'
import { THEMES } from '../../context/themes'
import { useTheme } from '../../context/useTheme'
import SettingsSection from './SettingsSection'

// Kartu pilihan: radio tersembunyi (tetap bisa dipilih dengan keyboard) + label sebagai kartu.
const card =
  'block cursor-pointer rounded-lg border-2 border-muted p-1 peer-focus-visible:ring-2 peer-focus-visible:ring-ring peer-data-[state=checked]:border-primary'

// Pratinjau mini tema, warnanya sengaja tetap (bukan mengikuti tema yang sedang aktif).
function ThemePreview({ theme }) {
  const [bg, panel, bar] = THEMES[theme].preview
  return (
    <div className="grid gap-2 rounded-md p-2" style={{ background: bg }} aria-hidden="true">
      {[0, 1, 2].map((i) => (
        <div key={i} className="flex items-center gap-2 rounded-md p-2" style={{ background: panel }}>
          {i > 0 && <span className="size-4 shrink-0 rounded-full" style={{ background: bar }} />}
          <div className="grid flex-1 gap-1.5">
            <span className="h-2 rounded" style={{ background: bar, width: i ? '70%' : '50%' }} />
            {i === 0 && <span className="h-2 w-4/5 rounded" style={{ background: bar }} />}
          </div>
        </div>
      ))}
    </div>
  )
}

export default function AppearanceSettings() {
  const theme = useTheme()
  const [font, setFont] = useState(theme.font)
  const [choice, setChoice] = useState(theme.theme)

  function save() {
    theme.setFont(font)
    theme.setTheme(choice)
    toast.success('Tampilan disimpan')
  }

  return (
    <SettingsSection
      title="Tampilan"
      description="Font dan tema antarmuka."
      onSubmit={save}
      saveLabel="Simpan"
    >
      <fieldset className="grid gap-3">
        <legend className="mb-3 text-sm font-medium">Font</legend>
        <RadioGroup value={font} onValueChange={setFont} className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          {Object.entries(FONTS).map(([value, { label, family }]) => (
            <div key={value}>
              <RadioGroupItem value={value} id={`font-${value}`} className="peer sr-only" />
              <Label htmlFor={`font-${value}`} className={cn(card, 'grid gap-1 px-3 py-2.5 font-normal')}>
                <span className="text-2xl font-semibold" style={{ fontFamily: family }} aria-hidden="true">
                  Aa
                </span>
                <span className="text-sm">{label}</span>
              </Label>
            </div>
          ))}
        </RadioGroup>
      </fieldset>

      <fieldset className="grid gap-3">
        <legend className="mb-3 text-sm font-medium">Tema</legend>
        <RadioGroup value={choice} onValueChange={setChoice} className="grid max-w-xl grid-cols-2 gap-4 sm:grid-cols-3">
          {Object.entries(THEMES).map(([value, { label }]) => (
            <div key={value}>
              <RadioGroupItem value={value} id={`theme-${value}`} className="peer sr-only" />
              <Label
                htmlFor={`theme-${value}`}
                className="grid cursor-pointer gap-2 rounded-lg font-normal peer-focus-visible:ring-2 peer-focus-visible:ring-ring"
              >
                <span
                  className={cn(
                    'block rounded-lg border-2 p-1',
                    value === choice ? 'border-primary' : 'border-muted',
                  )}
                >
                  <ThemePreview theme={value} />
                </span>
                <span className="text-center text-sm">
                  {label}
                  {value === 'palet' && <span className="text-muted-foreground"> (bawaan)</span>}
                </span>
              </Label>
            </div>
          ))}
        </RadioGroup>
      </fieldset>
    </SettingsSection>
  )
}

import { useState } from 'react'
import { toast } from 'sonner'
import { Checkbox } from '@/components/ui/checkbox'
import { Label } from '@/components/ui/label'
import { useAuth } from '../../context/useAuth'
import { LOCKED_MENU } from '../../utils/prefs'
import SettingsSection from './SettingsSection'

// groups: grup menu sidebar peran ini (CAREGIVER_GROUPS / ADMIN_GROUPS).
export default function SidebarSettings({ groups }) {
  const { savePrefs, user } = useAuth()
  const [hidden, setHidden] = useState(() => new Set(user.prefs.hiddenMenu))

  function toggle(to, shown) {
    setHidden((h) => {
      const next = new Set(h)
      if (shown) next.delete(to)
      else next.add(to)
      return next
    })
  }

  function save() {
    savePrefs({ hiddenMenu: [...hidden].filter((to) => !LOCKED_MENU.includes(to)) })
    toast.success('Menu sidebar disimpan')
  }

  return (
    <SettingsSection
      title="Sidebar"
      description="Pilih menu tampil. Menu tersembunyi tetap tersedia di Ctrl+K."
      onSubmit={save}
      saveLabel="Simpan"
    >
      {groups.map((group) => (
        <fieldset key={group.label} className="grid gap-3">
          <legend className="mb-3 text-sm font-medium">{group.label}</legend>
          {group.items.map(({ to, label, icon: Icon }) => {
            const locked = LOCKED_MENU.includes(to)
            const id = `menu-${to.replace(/\W+/g, '-')}`
            return (
              <div key={to} className="flex items-center gap-3">
                <Checkbox
                  id={id}
                  checked={locked || !hidden.has(to)}
                  disabled={locked}
                  onCheckedChange={(v) => toggle(to, v === true)}
                />
                <Label htmlFor={id} className="flex cursor-pointer items-center gap-2 font-normal peer-disabled:cursor-default peer-disabled:opacity-100">
                  <Icon className="size-4 text-muted-foreground" aria-hidden="true" />
                  {label}
                  {locked && <span className="text-muted-foreground">(selalu tampil)</span>}
                </Label>
              </div>
            )
          })}
        </fieldset>
      ))}
    </SettingsSection>
  )
}

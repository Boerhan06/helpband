import { useState } from 'react'
import { toast } from 'sonner'
import { Label } from '@/components/ui/label'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { FormField, TextInput } from '../../components/FormField'
import { useAuth } from '../../context/useAuth'
import { useData } from '../../context/useData'
import { TIME_ZONES } from '../../utils/format'
import SettingsSection from './SettingsSection'

const LANGUAGES = { id: 'Bahasa Indonesia', en: 'English' }

const clockIn = (tz) => new Date().toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit', timeZone: tz })

export default function AccountSettings() {
  const { user, savePrefs } = useAuth()
  const { upsertUser } = useData()
  const [form, setForm] = useState({ name: user.name, language: user.prefs.language, timezone: user.prefs.timezone })
  const [error, setError] = useState(null)
  const set = (key) => (value) => setForm((f) => ({ ...f, [key]: value }))

  function save() {
    if (!form.name.trim()) return setError('Nama wajib diisi.')
    upsertUser({ id: user.id, name: form.name.trim() })
    savePrefs({ language: form.language, timezone: form.timezone })
    toast.success('Pengaturan akun disimpan')
  }

  return (
    <SettingsSection title="Akun" description="Nama, bahasa, dan zona waktu." onSubmit={save} saveLabel="Simpan">
      <FormField id="a-name" label="Nama" error={error}>
        <TextInput
          id="a-name"
          value={form.name}
          error={error}
          onChange={(e) => {
            set('name')(e.target.value)
            setError(null)
          }}
        />
      </FormField>

      <div className="grid gap-2">
        <Label htmlFor="a-language">Bahasa</Label>
        <Select value={form.language} onValueChange={set('language')}>
          <SelectTrigger id="a-language" className="w-full sm:w-64" aria-describedby="a-language-desc">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            {Object.entries(LANGUAGES).map(([value, label]) => (
              <SelectItem key={value} value={value}>
                {label}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
        <p id="a-language-desc" className="text-xs text-muted-foreground">
          {form.language === 'en' ? 'Belum tersedia; tetap Bahasa Indonesia.' : 'Bahasa antarmuka.'}
        </p>
      </div>

      <div className="grid gap-2">
        <Label htmlFor="a-timezone">Zona waktu</Label>
        <Select value={form.timezone} onValueChange={set('timezone')}>
          <SelectTrigger id="a-timezone" className="w-full sm:w-64" aria-describedby="a-timezone-desc">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            {Object.entries(TIME_ZONES).map(([value, label]) => (
              <SelectItem key={value} value={value}>
                {label}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
        <p id="a-timezone-desc" className="text-xs text-muted-foreground">
          Waktu lokal: {clockIn(form.timezone)}.
        </p>
      </div>
    </SettingsSection>
  )
}

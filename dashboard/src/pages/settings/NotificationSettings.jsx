import { useState } from 'react'
import { toast } from 'sonner'
import { Label } from '@/components/ui/label'
import { RadioGroup, RadioGroupItem } from '@/components/ui/radio-group'
import { useAuth } from '../../context/useAuth'
import { useData } from '../../context/useData'
import SettingsSection from './SettingsSection'
import SwitchRow from './SwitchRow'

const NOTIFY = [
  ['all', 'Semua SOS'],
  ['critical', 'Hanya SOS CRITICAL'],
  ['none', 'Tidak ada'],
]

export default function NotificationSettings() {
  const { user, savePrefs } = useAuth()
  const { settings, setSettings, integrations } = useData()
  const p = user.prefs
  const [form, setForm] = useState({
    notify: p.notify,
    alarmSound: settings.alarmSound !== false,
    telegram: p.telegram,
    dailyEmail: p.dailyEmail,
    lowBattery: p.lowBattery,
    offline: p.offline,
  })
  const set = (key) => (value) => setForm((f) => ({ ...f, [key]: value }))
  const telegramReady = integrations.find((i) => i.id === 'telegram')?.connected

  function save() {
    const { alarmSound, ...prefs } = form
    savePrefs(prefs)
    setSettings({ alarmSound })
    toast.success('Pengaturan notifikasi disimpan')
  }

  return (
    <SettingsSection
      title="Notifikasi"
      description="Atur alarm dan peringatan perangkat."
      onSubmit={save}
      saveLabel="Simpan"
    >
      <fieldset className="grid gap-3">
        <legend className="mb-2 text-sm font-medium">Filter alarm</legend>
        <RadioGroup value={form.notify} onValueChange={set('notify')} aria-describedby="n-notify-desc">
          {NOTIFY.map(([value, label]) => (
            <div key={value} className="flex items-center gap-3">
              <RadioGroupItem value={value} id={`n-${value}`} />
              <Label htmlFor={`n-${value}`} className="cursor-pointer font-normal">
                {label}
              </Label>
            </div>
          ))}
        </RadioGroup>
        <p id="n-notify-desc" className="text-xs text-muted-foreground">
          Berlaku untuk suara alarm. Banner SOS tetap tampil.
        </p>
      </fieldset>

      <div className="grid gap-3">
        <h3 className="text-sm font-medium">Saluran & Peringatan</h3>
        <SwitchRow
          id="n-sound"
          label="Suara alarm"
          description="Bunyi peringatan saat ada SOS aktif."
          checked={form.alarmSound}
          onChange={set('alarmSound')}
        />
        <SwitchRow
          id="n-telegram"
          label="Telegram"
          description={telegramReady ? 'Terhubung (simulasi).' : 'Belum dihubungkan admin.'}
          checked={form.telegram}
          onChange={set('telegram')}
        />
        <SwitchRow
          id="n-email"
          label="Ringkasan email"
          description={`Laporan harian ke ${user.email}.`}
          checked={form.dailyEmail}
          onChange={set('dailyEmail')}
        />
        <SwitchRow
          id="n-battery"
          label="Baterai lemah"
          description="Notifikasi saat daya di bawah 20%."
          checked={form.lowBattery}
          onChange={set('lowBattery')}
        />
        <SwitchRow
          id="n-offline"
          label="Gelang offline"
          description="Notifikasi saat perangkat terputus."
          checked={form.offline}
          onChange={set('offline')}
        />
      </div>
    </SettingsSection>
  )
}

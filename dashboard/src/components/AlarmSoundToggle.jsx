import { Volume2, VolumeX } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { cn } from 'cn'
import { useData } from '../context/useData'
import { useAlarmSound } from '../hooks/useAlarmSound'

// Suara peringatan selama ada SOS belum ditanggapi, dan tombol untuk membisukannya.
// Tombol hanya tampil saat alarm aktif; pilihan disimpan di pengaturan.
export default function AlarmSoundToggle({ active }) {
  const { settings, setSettings } = useData()
  const soundOn = settings.alarmSound !== false
  useAlarmSound(active, soundOn)
  if (!active) return null

  const label = soundOn ? 'Matikan suara alarm' : 'Nyalakan suara alarm'
  return (
    <Button
      type="button"
      variant="ghost"
      size="icon"
      aria-label={label}
      aria-pressed={!soundOn}
      title={label}
      onClick={() => setSettings({ alarmSound: !soundOn })}
      className={cn('cursor-pointer', soundOn ? 'text-crit hover:text-crit' : 'text-muted-foreground')}
    >
      {soundOn ? <Volume2 className="motion-safe:animate-pulse" /> : <VolumeX />}
    </Button>
  )
}

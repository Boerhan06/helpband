import { Siren, Watch } from 'lucide-react'
import { Link } from 'react-router-dom'
import { cn } from 'cn'
import { useData } from '../context/useData'
import { cardTone, sosState } from '../utils/status'
import { statusLine } from '../utils/deviceStatus'
import { useNow } from '../hooks/useNow'
import { formatBpm } from '../utils/format'

// Kartu kecil satu gelang di Dashboard admin. Warna mengikuti status
// (merah/amber penuh saat SOS, amber muda perlu perhatian, abu-abu offline), selalu dengan teks.
export default function DeviceMiniCard({ deviceId }) {
  useNow()
  const { devices, pendingOf, wearerOf } = useData()
  const d = devices[deviceId]
  const state = sosState(d, pendingOf(deviceId))
  const tone = cardTone(state)
  const Icon = d?.sos_active ? Siren : Watch

  return (
    <Link
      to={`/admin/gelang/${deviceId}`}
      data-tile={`${wearerOf(deviceId)}, ${deviceId}`}
      className={cn(
        'flex min-h-0 flex-col justify-between gap-2 rounded-xl border bg-card p-3 transition-colors hover:border-ring focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none',
        tone.className,
        tone.solid && 'text-white',
      )}
    >
      <span className="flex items-center gap-2 text-sm">
        <Icon className="size-4 shrink-0" aria-hidden="true" />
        <span className="truncate font-medium">{wearerOf(deviceId)}</span>
        <span className={cn('ml-auto shrink-0 font-mono text-[11px]', tone.solid ? 'text-white' : 'text-muted-foreground')}>{deviceId}</span>
      </span>
      <span className="grid gap-0.5">
        <span className="text-lg leading-tight font-semibold">{state.label}</span>
        <span className={cn('truncate text-xs', tone.solid ? 'text-white/90' : 'text-muted-foreground')}>{d ? statusLine(d, pendingOf(deviceId)) : '—'}</span>
      </span>
      <span className={cn('flex gap-3 text-xs tabular-nums', tone.solid ? 'text-white/90' : 'text-muted-foreground')}>
        <span>{formatBpm(d?.bpm, d?.bpm_valid)} BPM</span>
        <span>·</span>
        <span>{d?.battery_pct == null ? '—' : `${d.battery_pct}%`}</span>
      </span>
    </Link>
  )
}

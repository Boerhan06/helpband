import { Siren } from 'lucide-react'
import { Link } from 'react-router-dom'
import { Button } from '@/components/ui/button'
import { cn } from 'cn'
import { useData } from '../context/useData'
import { useNow } from '../hooks/useNow'
import { TRIGGER_LABEL, formatBpm, timeAgo, urgencyStyle } from '../utils/format'

// Kritis dulu, lalu yang terbaru.
const mostUrgent = (events) =>
  [...events].sort(
    (a, b) => (b.urgency === 'CRITICAL') - (a.urgency === 'CRITICAL') || b.timestamp_ms - a.timestamp_ms,
  )[0]

// Banner alarm global: tampil selama ada SOS yang belum ditanggapi.
// Suara dan tombol bisunya ada di header (AlarmSoundToggle).
// onAck null = hanya lihat (admin) → tombol menuju log SOS.
export default function AlarmBanner({ events, onAck, viewTo }) {
  useNow()
  const { wearerOf } = useData()
  if (!events.length) return null

  const e = mostUrgent(events)
  const crit = e.urgency === 'CRITICAL'
  const rest = events.length - 1

  return (
    <div
      role="alert"
      data-alarm
      className={cn(
        'flex shrink-0 flex-wrap items-center gap-x-3 gap-y-1 rounded-lg py-1.5 pr-1.5 pl-3 text-sm text-white',
        crit ? 'bg-crit-solid' : 'bg-high-solid',
      )}
    >
      <Siren className="size-4 shrink-0 motion-safe:animate-pulse" aria-hidden="true" />
      <p className="min-w-0 flex-1 leading-snug sm:truncate">
        <strong className="font-semibold">SOS {urgencyStyle(e.urgency).label.toLowerCase()}</strong>
        {' · '}
        {wearerOf(e.deviceId)}, {e.deviceId}
        {' · '}
        {TRIGGER_LABEL[e.trigger_source]}, {timeAgo(e.timestamp_ms)}
        {' · '}
        <span className="tabular-nums">BPM {formatBpm(e.bpm, e.bpm_valid)}</span>
        {rest > 0 && <span className="font-medium"> · +{rest} lagi</span>}
      </p>
      <div className="flex items-center gap-1">
        {onAck ? (
          <Button
            type="button"
            size="sm"
            variant="secondary"
            className="cursor-pointer bg-white text-black hover:bg-white/90"
            onClick={() => onAck(e)}
          >
            Tanggapi
          </Button>
        ) : (
          <Button asChild size="sm" variant="secondary" className="bg-white text-black hover:bg-white/90">
            <Link to={viewTo}>Buka Log</Link>
          </Button>
        )}
      </div>
    </div>
  )
}

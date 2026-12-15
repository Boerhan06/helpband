import { Watch, Wifi, WifiOff } from 'lucide-react'
import { cn } from 'cn'
import { CardTitle } from '@/components/ui/card'
import Tile from '../Tile'
import { useNow } from '../../hooks/useNow'
import { timeAgo } from '../../utils/format'
import { lastInferenceMs } from '../../utils/status'

// Info perangkat yang sekunder bagi caregiver: koneksi dan model TinyML.
export default function DeviceTile({ device, events, className }) {
  useNow()
  const online = device?.status === 'ONLINE'
  const Icon = online ? Wifi : WifiOff
  const inferenceMs = lastInferenceMs(events)

  return (
    <Tile
      to="/perangkat"
      icon={Watch}
      label="Perangkat"
      status={
        device?.stale
          ? `Offline · ${timeAgo(device.last_seen_ms)}`
          : device?.last_seen_ms
            ? timeAgo(device.last_seen_ms)
            : 'Belum ada data'
      }
      visual
      className={cn(device && !online && 'bg-offline-soft', className)}
    >
      <div className="flex h-full flex-col justify-center gap-2">
        <div className="flex items-center gap-2">
          <span className="relative grid size-5 place-items-center">
            {online && (
              <span className="absolute inset-1 rounded-full bg-chart-1/40 motion-safe:animate-ping" />
            )}
            <Icon size={18} className={cn('relative', online ? 'text-ok' : 'text-offline')} />
          </span>
          <CardTitle className="text-xl tracking-tight">
            {!device ? '—' : online ? 'Online' : 'Offline'}
          </CardTitle>
        </div>
        <dl className="grid gap-1.5 text-xs leading-none text-muted-foreground">
          <div className="flex justify-between">
            <dt>Model</dt>
            <dd className="font-medium text-foreground">{device?.model_version || '—'}</dd>
          </div>
          <div className="flex justify-between">
            <dt>Inferensi</dt>
            <dd className="font-medium text-foreground tabular-nums">
              {inferenceMs == null ? '—' : `${inferenceMs} ms`}
            </dd>
          </div>
        </dl>
      </div>
    </Tile>
  )
}

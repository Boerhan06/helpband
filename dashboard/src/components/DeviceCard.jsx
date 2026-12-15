import { Siren, Watch } from 'lucide-react'
import { Badge } from '@/components/ui/badge'
import { CardTitle } from '@/components/ui/card'
import { cn } from 'cn'
import StatusBadge from './StatusBadge'
import Tile from './Tile'
import { useData } from '../context/useData'
import { useNow } from '../hooks/useNow'
import { formatBpm } from '../utils/format'
import { cardTone, sosState } from '../utils/status'
import { statusLine } from '../utils/deviceStatus'

// Kartu satu gelang di ringkasan admin; warnanya mengikuti urgensi.
// to: tujuan saat kartu diklik (admin: detail gelang; penanggap: Gelang Saya).
export default function DeviceCard({ deviceId, to = `/admin/gelang/${deviceId}` }) {
  useNow()
  const { devices, pendingOf, wearerOf } = useData()
  const device = devices[deviceId]
  const pending = pendingOf(deviceId)
  const online = device.status === 'ONLINE'
  const low = device.battery_pct != null && device.battery_pct < 20

  const state = sosState(device, pending)
  const unknown = state.tone === 'neutral'
  const surface = cardTone(state)

  return (
    <Tile
      to={to}
      icon={device.sos_active ? Siren : Watch}
      label={wearerOf(deviceId)}
      action={<StatusBadge urgency={device.urgency} offline={unknown} />}
      status={statusLine(device, pending)}
      statusTone={state.tone === 'high' || low ? 'text-high' : 'text-muted-foreground'}
      solid={surface.solid}
      className={surface.className}
    >
      <CardTitle className="text-2xl tracking-tight">
        {state.label}
      </CardTitle>
      <dl className="mt-2.5 grid grid-cols-3 gap-3">
        <Field label="Koneksi" value={online ? 'Online' : 'Offline'} solid={surface.solid} />
        <Field
          label="BPM"
          value={formatBpm(device.bpm, device.bpm_valid)}
          solid={surface.solid}
        />
        <Field
          label="Baterai"
          value={low ? <Badge variant="high">{device.battery_pct}%</Badge> : device.battery_pct == null ? '—' : `${device.battery_pct}%`}
          solid={surface.solid}
        />
      </dl>
    </Tile>
  )
}

function Field({ label, value, solid }) {
  return (
    <div className="min-w-0 leading-tight">
      <dt className={cn('text-xs', solid ? 'text-white' : 'text-muted-foreground')}>{label}</dt>
      <dd className="truncate text-sm font-medium tabular-nums">{value}</dd>
    </div>
  )
}

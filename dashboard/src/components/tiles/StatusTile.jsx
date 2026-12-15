import { CircleHelp, ShieldCheck, Siren, TriangleAlert } from 'lucide-react'
import { CardTitle } from '@/components/ui/card'
import { cn } from 'cn'
import StatusBadge from '../StatusBadge'
import Tile from '../Tile'
import { cardTone, sosState } from '../../utils/status'

const ICON = { neutral: CircleHelp, ok: ShieldCheck, high: TriangleAlert, crit: Siren }
const RING = {
  neutral: 'bg-offline/15 text-offline',
  ok: 'bg-ok/15 text-ok',
  high: 'bg-high/15 text-high',
}

function statusText(device, pending, { tone, active }) {
  if (!device) return 'Menunggu data'
  if (device.stale) {
    if (pending > 0) return `Offline · ${pending} menunggu`
    return 'Offline · data terakhir'
  }
  if (tone === 'neutral') return 'Offline'
  const offline = device.status !== 'ONLINE' ? ' · offline' : ''
  if (pending > 0) return `${pending} menunggu${offline}`
  return active ? `Ditanggapi${offline}` : 'Aman'
}


// Kartu darurat: netral saat aman, tint amber saat perlu perhatian, penuh + berdenyut saat SOS aktif.
export default function StatusTile({ device, pending, className }) {
  const state = sosState(device, pending)
  const surface = cardTone(state)
  const Icon = state.active ? Siren : ICON[state.tone]

  return (
    <Tile
      to="/riwayat-sos"
      label="Status SOS"
      action={device && <StatusBadge urgency={device.urgency} offline={state.tone === 'neutral'} stale={Boolean(device.stale)} />}
      status={statusText(device, pending, state)}
      statusTone={state.tone === 'high' ? 'text-high' : undefined}
      solid={surface.solid}
      visual
      className={cn(surface.className, className)}
    >
      <div className="flex h-full items-center gap-4">
        <span
          className={cn(
            'relative grid aspect-square h-full max-h-20 shrink-0 place-items-center overflow-hidden rounded-full',
            surface.solid ? 'bg-white/20 text-white' : RING[state.tone],
          )}
        >
          {state.active && (
            <span className="absolute inset-[22%] rounded-full bg-white/30 motion-safe:animate-ping" />
          )}
          <Icon className="relative size-1/2" strokeWidth={1.75} />
        </span>
        <CardTitle
          role={state.active ? 'alert' : 'status'}
          className="text-3xl leading-none font-bold tracking-tight"
        >
          {state.label}
        </CardTitle>
      </div>
    </Tile>
  )
}

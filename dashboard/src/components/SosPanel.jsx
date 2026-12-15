import { Hand, RotateCw, ShieldCheck } from 'lucide-react'
import { Avatar, AvatarFallback } from '@/components/ui/avatar'
import { Badge } from '@/components/ui/badge'
import { Card, CardAction, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Separator } from '@/components/ui/separator'
import AckButton from './AckButton'
import DetailLink from './DetailLink'
import EmptyState from './EmptyState'
import SosDonut from './SosDonut'
import StatusBadge from './StatusBadge'
import { useNow } from '../hooks/useNow'
import { TRIGGER_LABEL, formatBpm, gestureLabel, timeAgo } from '../utils/format'

const MAX = 5

// Panel SOS: donat pemicu di atas, lima kejadian terbaru di bawah.
// ack null = hanya lihat (admin).
export default function SosPanel({ events, pending, ack, stale = false,className }) {
  useNow()
  const count = (source) => events.filter((e) => e.trigger_source === source).length
  const gesture = count('gesture')
  const touch = count('touch')

  return (
    <Card data-recent className={`min-h-0 min-w-0 gap-2 py-3 shadow-none ${className}`}>
      <CardHeader className="items-center gap-0 px-4">
        <CardTitle className="flex items-center gap-2 font-medium">
          <h2>SOS Terakhir</h2>
          {stale ? (
            <Badge variant="offline">Offline</Badge>
          ) : pending > 0 ? (
            <Badge variant="critical">{pending} menunggu</Badge>
          ) : (
            events.length > 0 && <Badge variant="normal">Aman</Badge>
          )}
        </CardTitle>
        <CardAction>
          <DetailLink to="/riwayat-sos" label="SOS terakhir" />
        </CardAction>
      </CardHeader>

      <CardContent className="flex min-h-0 flex-1 flex-col gap-2 px-4 lg:[container-type:size]">
        <div className="flex h-32 items-center justify-center gap-5 lg:h-auto lg:min-h-20 lg:flex-1 lg:[@container(min-height:560px)]:flex-col">
          <SosDonut total={events.length} gesture={gesture} touch={touch} />
          <ul className="grid min-w-30 gap-2 text-sm lg:[@container(min-height:560px)]:flex lg:[@container(min-height:560px)]:gap-6">
            <Source icon={RotateCw} label="Gestur" value={gesture} color="var(--chart-1)" />
            <Source icon={Hand} label="Sentuhan" value={touch} color="var(--chart-2)" />
          </ul>
        </div>
        <Separator />
        {events.length === 0 ? (
          <EmptyState icon={ShieldCheck} title="Belum ada SOS" className="py-6" />
        ) : (
          <ul className="divide-y">
            {events.slice(0, MAX).map((e) => (
              <EventRow key={e.id} event={e} ack={ack} />
            ))}
          </ul>
        )}
      </CardContent>
    </Card>
  )
}

function Source({ icon: Icon, label, value, color }) {
  return (
    <li className="flex items-center gap-2">
      <span className="size-2.5 rounded-sm" style={{ background: color }} />
      <Icon size={15} className="text-muted-foreground" />
      {label}
      <strong className="ml-auto text-lg leading-none font-semibold tabular-nums">{value}</strong>
    </li>
  )
}

function EventRow({ event: e, ack }) {
  const touch = e.trigger_source === 'touch'
  const Icon = touch ? Hand : RotateCw

  return (
    <li className="flex h-15 items-center gap-3">
      <Avatar className="size-9">
        <AvatarFallback className="text-primary">
          <Icon size={16} />
        </AvatarFallback>
      </Avatar>
      <div className="min-w-0 flex-1 leading-tight">
        <p className="flex items-center gap-2 text-sm font-medium">
          <span className="truncate">{touch ? 'Sensor sentuh' : gestureLabel(e.gesture)}</span>
          <StatusBadge urgency={e.urgency} />
        </p>
        <p className="mt-0.5 truncate text-xs text-muted-foreground">
          {TRIGGER_LABEL[e.trigger_source] || e.trigger_source}, {timeAgo(e.timestamp_ms)}
        </p>
      </div>
      {!e.acknowledged && ack ? (
        <AckButton eventId={e.id} ack={ack} />
      ) : (
        <span className="text-right text-xs leading-tight whitespace-nowrap text-muted-foreground tabular-nums">
          {formatBpm(e.bpm, e.bpm_valid)} BPM
          <span className={`block ${e.acknowledged ? '' : 'text-crit'}`}>
            {e.acknowledged ? 'Ditanggapi' : 'Menunggu'}
          </span>
        </span>
      )}
    </li>
  )
}

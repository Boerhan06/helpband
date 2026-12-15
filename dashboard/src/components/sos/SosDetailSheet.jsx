import { Hand, RotateCw } from 'lucide-react'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Separator } from '@/components/ui/separator'
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetFooter,
  SheetHeader,
  SheetTitle,
} from '@/components/ui/sheet'
import { cn } from 'cn'
import { useData } from '../../context/useData'
import { useNow } from '../../hooks/useNow'
import {
  RESPONSE_ACTIONS,
  TRIGGER_LABEL,
  formatBpm,
  formatTime,
  gestureLabel,
  timeAgo,
} from '../../utils/format'
import { EventStatus, UrgencyLabel } from './labels'
import { useRespond } from './useRespond'

const minutes = (a, b) => Math.max(1, Math.round((b - a) / 60000))

// Detail satu kejadian: ringkasan, linimasa Terpicu → Ditanggapi → Selesai, dan catatan.
export default function SosDetailSheet({ event, onClose }) {
  return (
    <Sheet open={!!event} onOpenChange={(o) => !o && onClose()}>
      <SheetContent className="w-full gap-0 sm:max-w-md">{event && <Detail event={event} />}</SheetContent>
    </Sheet>
  )
}

function Detail({ event: e }) {
  useNow()
  const { wearerOf, userName } = useData()
  const act = useRespond()
  const touch = e.trigger_source === 'touch'
  const Icon = touch ? Hand : RotateCw

  const steps = [
    { label: 'Terpicu', at: e.timestamp_ms, done: true, text: `${TRIGGER_LABEL[e.trigger_source]} dari ${wearerOf(e.deviceId)}` },
    {
      label: 'Ditanggapi',
      at: e.acknowledged_at_ms,
      done: e.status !== 'triggered',
      text: e.acknowledged_by
        ? `${userName(e.acknowledged_by)}${e.response_action ? `, ${RESPONSE_ACTIONS[e.response_action].label.toLowerCase()}` : ''}${
            e.acknowledged_at_ms ? ` (${minutes(e.timestamp_ms, e.acknowledged_at_ms)} menit setelah terpicu)` : ''
          }`
        : e.assigned_to
          ? `Ditugaskan ke ${userName(e.assigned_to)}, menunggu tanggapan`
          : 'Menunggu penanggap',
    },
    {
      label: e.status === 'false_alarm' ? 'Alarm palsu' : 'Selesai',
      at: e.resolved_at_ms,
      done: ['resolved', 'false_alarm'].includes(e.status),
      text: e.status === 'false_alarm' ? 'Ditutup sebagai alarm palsu' : ['resolved'].includes(e.status) ? 'Kejadian ditutup' : 'Belum selesai',
    },
  ]

  return (
    <>
      <SheetHeader className="border-b">
        <SheetTitle className="flex items-center gap-2">
          <span className="font-mono">{e.id}</span>
          <Badge variant="outline">
            <Icon /> {TRIGGER_LABEL[e.trigger_source]}
          </Badge>
        </SheetTitle>
        <SheetDescription>
          {wearerOf(e.deviceId)}, {e.deviceId} · {formatTime(e.timestamp_ms)} ({timeAgo(e.timestamp_ms)})
        </SheetDescription>
      </SheetHeader>

      <div className="grid gap-5 overflow-y-auto p-4">
        <dl className="grid grid-cols-2 gap-3 text-sm">
          <Field label="Status"><EventStatus status={e.status} /></Field>
          <Field label="Urgensi"><UrgencyLabel urgency={e.urgency} /></Field>
          <Field label="BPM saat SOS">{formatBpm(e.bpm, e.bpm_valid)}</Field>
          <Field label="Pemicu">{touch ? 'Sensor sentuh' : gestureLabel(e.gesture)}</Field>
          <Field label="Model">{e.model_version || '—'}</Field>
          <Field label="Inferensi">{touch || e.inference_ms == null ? '—' : `${e.inference_ms} ms`}</Field>
        </dl>

        <Separator />
        <section aria-labelledby="timeline">
          <h3 id="timeline" className="mb-3 text-sm font-medium">
            Linimasa
          </h3>
          <ol className="grid gap-0">
            {steps.map((s, i) => (
              <li key={s.label} className="relative flex gap-3 pb-5 last:pb-0">
                {i < steps.length - 1 && (
                  <span className={cn('absolute top-4 left-[7px] h-full w-0.5', s.done && steps[i + 1].done ? 'bg-primary' : 'bg-border')} />
                )}
                <span
                  className={cn('relative mt-0.5 size-4 shrink-0 rounded-full border-2', s.done ? 'border-primary bg-primary' : 'border-border bg-background')}
                  aria-hidden="true"
                />
                <div className="min-w-0 text-sm leading-tight">
                  <p className="font-medium">
                    {s.label}
                    <span className="sr-only">{s.done ? ' (sudah)' : ' (belum)'}</span>
                  </p>
                  <p className="text-muted-foreground">{s.text}</p>
                  {s.done && s.at && <p className="text-xs text-muted-foreground">{formatTime(s.at)}</p>}
                </div>
              </li>
            ))}
          </ol>
        </section>

        <Separator />
        <section aria-labelledby="catatan">
          <h3 id="catatan" className="mb-1 text-sm font-medium">
            Catatan
          </h3>
          <p className="text-sm whitespace-pre-line text-muted-foreground">{e.note || 'Belum ada catatan.'}</p>
        </section>
      </div>

      {act && ['triggered', 'acknowledged'].includes(e.status) && (
        <SheetFooter className="border-t">
          {e.status === 'triggered' ? (
            <Button variant="destructive" onClick={() => act.respond(e)}>
              Tanggapi
            </Button>
          ) : (
            <Button onClick={() => act.resolve(e)}>Tandai selesai</Button>
          )}
        </SheetFooter>
      )}
    </>
  )
}

function Field({ label, children }) {
  return (
    <div>
      <dt className="text-xs text-muted-foreground">{label}</dt>
      <dd className="mt-0.5 font-medium">{children}</dd>
    </div>
  )
}

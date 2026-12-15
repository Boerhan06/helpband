import { useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { Label } from '@/components/ui/label'
import { RadioGroup, RadioGroupItem } from '@/components/ui/radio-group'
import { Textarea } from '@/components/ui/textarea'
import { useAuth } from '../../context/useAuth'
import { useData } from '../../context/useData'
import { RESPONSE_ACTIONS, TRIGGER_LABEL, formatBpm, timeAgo, urgencyStyle } from '../../utils/format'

// Dialog tanggapan. mode "respond": pilih tindakan + catatan; mode "resolve": tutup kejadian.
// event null = tertutup.
export default function RespondDialog({ event, mode, onClose }) {
  return (
    <Dialog open={!!event} onOpenChange={(o) => !o && onClose()}>
      <DialogContent className="sm:max-w-lg">
        {event && <Body key={`${event.id}-${mode}`} event={event} mode={mode} onClose={onClose} />}
      </DialogContent>
    </Dialog>
  )
}

function Body({ event: e, mode, onClose }) {
  const { user } = useAuth()
  const { updateEvent, wearerOf } = useData()
  const [action, setAction] = useState(null)
  const [note, setNote] = useState('')
  const [error, setError] = useState(null)
  const resolve = mode === 'resolve'

  function submit(ev) {
    ev.preventDefault()
    const now = Date.now()
    if (resolve) {
      updateEvent(e.deviceId, e.id, {
        status: 'resolved',
        resolved_at_ms: now,
        ...(note.trim() && { note: note.trim() }),
      })
      toast.success(`${e.id} ditandai selesai`)
      onClose()
      return
    }
    if (!action) {
      setError('Pilih tindakan yang kamu lakukan.')
      return
    }
    const falseAlarm = action === 'false_alarm'
    updateEvent(e.deviceId, e.id, {
      status: falseAlarm ? 'false_alarm' : 'acknowledged',
      response_action: action,
      acknowledged_by: user.id,
      acknowledged_at_ms: now,
      ...(falseAlarm && { resolved_at_ms: now }),
      ...(note.trim() && { note: note.trim() }),
    })
    toast.success(falseAlarm ? `${e.id} ditandai alarm palsu` : `${e.id} ditanggapi: ${RESPONSE_ACTIONS[action].label}`)
    onClose()
  }

  return (
    <form onSubmit={submit} className="grid gap-4">
      <DialogHeader>
        <DialogTitle>{resolve ? `Selesaikan ${e.id}` : `Tanggapi ${e.id}`}</DialogTitle>
        <DialogDescription>
          SOS {urgencyStyle(e.urgency).label.toLowerCase()} dari {wearerOf(e.deviceId)} ({e.deviceId}),{' '}
          {TRIGGER_LABEL[e.trigger_source].toLowerCase()}, {timeAgo(e.timestamp_ms)}, BPM {formatBpm(e.bpm, e.bpm_valid)}.
        </DialogDescription>
      </DialogHeader>

      {!resolve && (
        <fieldset className="grid gap-2">
          <legend className="mb-2 text-sm font-medium">Tindakan</legend>
          <RadioGroup
            value={action}
            onValueChange={(v) => {
              setAction(v)
              setError(null)
            }}
            aria-invalid={error ? true : undefined}
            className="gap-2"
          >
            {Object.entries(RESPONSE_ACTIONS).map(([key, a]) => (
              <Label
                key={key}
                htmlFor={`act-${key}`}
                className="flex cursor-pointer items-start gap-3 rounded-lg border p-3 font-normal has-data-[state=checked]:border-primary has-data-[state=checked]:bg-accent"
              >
                <RadioGroupItem id={`act-${key}`} value={key} className="mt-0.5" />
                <span className="grid gap-0.5">
                  <span className="font-medium">{a.label}</span>
                  <span className="text-xs text-muted-foreground">{a.hint}</span>
                </span>
              </Label>
            ))}
          </RadioGroup>
          {error && (
            <p role="alert" className="text-sm text-destructive">
              {error}
            </p>
          )}
        </fieldset>
      )}

      <div className="grid gap-2">
        <Label htmlFor="note">Catatan {resolve ? '(hasil penanganan)' : ''}</Label>
        <Textarea
          id="note"
          value={note}
          onChange={(ev) => setNote(ev.target.value)}
          placeholder={resolve ? 'Contoh: Pemakai sudah ditemani keluarga.' : 'Contoh: Sudah menelepon anaknya.'}
          maxLength={500}
        />
      </div>

      <DialogFooter>
        <Button type="button" variant="outline" onClick={onClose}>
          Batal
        </Button>
        <Button type="submit" variant={resolve ? 'default' : 'destructive'}>
          {resolve ? 'Tandai selesai' : 'Simpan tanggapan'}
        </Button>
      </DialogFooter>
    </form>
  )
}

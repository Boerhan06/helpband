import { useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { Label } from '@/components/ui/label'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { useData } from '../../context/useData'

// Admin menetapkan ulang penanggap untuk kejadian SOS yang belum ditanggapi.
export default function AssignDialog({ event, onClose }) {
  return (
    <Dialog open={!!event} onOpenChange={(o) => !o && onClose()}>
      <DialogContent className="sm:max-w-md">{event && <Body key={event.id} event={event} onClose={onClose} />}</DialogContent>
    </Dialog>
  )
}

function Body({ event: e, onClose }) {
  const { caregivers, caregiverOf, updateEvent, wearerOf, userName } = useData()
  const [userId, setUserId] = useState(e.assigned_to || caregiverOf(e.deviceId)?.id || '')

  function submit(ev) {
    ev.preventDefault()
    updateEvent(e.deviceId, e.id, { assigned_to: userId })
    toast.success(`${e.id} ditugaskan ke ${userName(userId)}`)
    onClose()
  }

  return (
    <form onSubmit={submit} className="grid gap-4">
      <DialogHeader>
        <DialogTitle>Tetapkan ulang penanggap</DialogTitle>
        <DialogDescription>
          {e.id} dari {wearerOf(e.deviceId)} ({e.deviceId}) belum ditanggapi. Pilih penanggap yang harus menangani kejadian ini.
        </DialogDescription>
      </DialogHeader>
      <div className="grid gap-2">
        <Label htmlFor="assign-to">Penanggap</Label>
        <Select value={userId} onValueChange={setUserId}>
          <SelectTrigger id="assign-to" className="w-full">
            <SelectValue placeholder="Pilih penanggap" />
          </SelectTrigger>
          <SelectContent>
            {caregivers.map((c) => (
              <SelectItem key={c.id} value={c.id}>
                {c.name} {c.device_ids.includes(e.deviceId) ? '(pemegang gelang)' : `(${c.device_ids.length} gelang)`}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>
      <DialogFooter>
        <Button type="button" variant="outline" onClick={onClose}>
          Batal
        </Button>
        <Button type="submit" disabled={!userId}>
          Tetapkan
        </Button>
      </DialogFooter>
    </form>
  )
}

import { useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { Label } from '@/components/ui/label'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { FormField, TextInput } from '../FormField'
import { useData } from '../../context/useData'

const NONE = 'none'

// Edit gelang: nama pemakai dan penanggap yang ditugaskan.
export default function DeviceFormDialog({ deviceId, onClose }) {
  return (
    <Dialog open={!!deviceId} onOpenChange={(o) => !o && onClose()}>
      <DialogContent className="sm:max-w-md">{deviceId && <Body key={deviceId} deviceId={deviceId} onClose={onClose} />}</DialogContent>
    </Dialog>
  )
}

function Body({ deviceId, onClose }) {
  const { wearerOf, caregiverOf, caregivers, setDeviceMeta, assignDevice } = useData()
  const [wearer, setWearer] = useState(wearerOf(deviceId) === '-' ? '' : wearerOf(deviceId))
  const [caregiver, setCaregiver] = useState(caregiverOf(deviceId)?.id || NONE)
  const [error, setError] = useState(null)

  function submit(e) {
    e.preventDefault()
    if (!wearer.trim()) {
      setError('Nama pemakai wajib diisi.')
      return
    }
    setDeviceMeta(deviceId, { wearer_name: wearer.trim() })
    assignDevice(deviceId, caregiver === NONE ? null : caregiver)
    toast.success(`${deviceId} disimpan`)
    onClose()
  }

  return (
    <form onSubmit={submit} className="grid gap-4" noValidate>
      <DialogHeader>
        <DialogTitle>Edit {deviceId}</DialogTitle>
        <DialogDescription>Nama pemakai dan penanggap yang menerima SOS dari gelang ini.</DialogDescription>
      </DialogHeader>
      <FormField id="d-wearer" label="Nama pemakai" error={error}>
        <TextInput
          id="d-wearer"
          value={wearer}
          onChange={(e) => {
            setWearer(e.target.value)
            setError(null)
          }}
          error={error}
          maxLength={60}
        />
      </FormField>
      <div className="grid gap-2">
        <Label htmlFor="d-caregiver">Penanggap</Label>
        <Select value={caregiver} onValueChange={setCaregiver}>
          <SelectTrigger id="d-caregiver" className="w-full">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value={NONE}>Belum ditugaskan</SelectItem>
            {caregivers.map((c) => (
              <SelectItem key={c.id} value={c.id}>
                {c.name} ({c.device_ids.filter((id) => id !== deviceId).length} gelang lain)
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
        {caregiver === NONE && (
          <p className="text-xs text-high">Tanpa penanggap, SOS dari gelang ini hanya terlihat oleh admin.</p>
        )}
      </div>
      <DialogFooter>
        <Button type="button" variant="outline" onClick={onClose}>
          Batal
        </Button>
        <Button type="submit">Simpan</Button>
      </DialogFooter>
    </form>
  )
}

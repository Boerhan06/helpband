import { Label } from '@/components/ui/label'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { FormField, TextInput } from '../FormField'
import { useData } from '../../context/useData'
import { NONE } from './connection'

// Langkah 1: ID gelang, nama pemakai, penanggap.
// fixedCaregiver: penanggap yang menghubungkan gelang otomatis menjadi penanggapnya.
export default function StepDetails({ form, setForm, errors, fixedCaregiver }) {
  const { caregivers } = useData()
  const set = (key) => (e) => setForm((f) => ({ ...f, [key]: key === 'id' ? e.target.value.trim().toLowerCase() : e.target.value }))

  return (
    <div className="grid gap-4">
      <FormField id="c-id" label="ID gelang" error={errors.id}>
        <TextInput id="c-id" value={form.id} onChange={set('id')} error={errors.id} placeholder="wristband-07" autoComplete="off" autoFocus />
        <p className="text-xs text-muted-foreground">Harus sama persis dengan ID yang ditulis di firmware gelang.</p>
      </FormField>
      <FormField id="c-wearer" label="Nama pemakai" error={errors.wearer}>
        <TextInput id="c-wearer" value={form.wearer} onChange={set('wearer')} error={errors.wearer} placeholder="Contoh: Partisipan-01" maxLength={60} />
      </FormField>
      <div className="grid gap-2">
        <Label htmlFor="c-caregiver">Penanggap</Label>
        {fixedCaregiver ? (
          <p id="c-caregiver" className="rounded-md border bg-muted/50 px-3 py-2 text-sm">
            {fixedCaregiver.name} (kamu)
          </p>
        ) : (
          <Select value={form.caregiver} onValueChange={(v) => setForm((f) => ({ ...f, caregiver: v }))}>
            <SelectTrigger id="c-caregiver" className="w-full">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value={NONE}>Belum ditugaskan</SelectItem>
              {caregivers.map((c) => (
                <SelectItem key={c.id} value={c.id}>
                  {c.name} ({c.device_ids.length} gelang)
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        )}
      </div>
    </div>
  )
}

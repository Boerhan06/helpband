import { Check, Link2 } from 'lucide-react'
import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog'
import { cn } from 'cn'
import { useData } from '../../context/useData'
import { useNow } from '../../hooks/useNow'
import { validateDeviceId } from './firmware'
import { NONE, waitState } from './connection'
import StepDetails from './StepDetails'
import StepGuide from './StepGuide'
import StepWait from './StepWait'

const STEPS = ['Data', 'Firmware', 'Sinyal']

// Dialog bertahap "Hubungkan Gelang".
// fixedCaregiver: penanggap yang sedang masuk (gelang otomatis miliknya); null untuk admin.
// detailPath(id) → halaman detail gelang setelah tersambung.
export default function ConnectDeviceDialog({ fixedCaregiver = null, detailPath, size = 'sm' }) {
  const [open, setOpen] = useState(false)
  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button size={size} className="cursor-pointer">
          <Link2 /> Hubungkan Gelang
        </Button>
      </DialogTrigger>
      <DialogContent className="sm:max-w-lg" onInteractOutside={(e) => e.preventDefault()}>
        {open && <Wizard fixedCaregiver={fixedCaregiver} detailPath={detailPath} onClose={() => setOpen(false)} />}
      </DialogContent>
    </Dialog>
  )
}

function Wizard({ fixedCaregiver, detailPath, onClose }) {
  const { deviceIds, registerDevice, devices, connection } = useData()
  const navigate = useNavigate()
  const now = useNow()
  const [step, setStep] = useState(0)
  const [form, setForm] = useState({ id: '', wearer: '', caregiver: NONE })
  const [errors, setErrors] = useState({})
  const [startedAt, setStartedAt] = useState(null)
  const state = startedAt ? waitState(devices[form.id], startedAt, now, connection) : null

  function next() {
    if (step === 0) {
      const found = { id: validateDeviceId(form.id, deviceIds), wearer: form.wearer.trim() ? null : 'Nama pemakai wajib diisi.' }
      setErrors(found)
      if (found.id || found.wearer) return
      setStep(1)
    } else if (step === 1) {
      registerDevice(form.id, {
        wearer: form.wearer.trim(),
        caregiverId: fixedCaregiver?.id || (form.caregiver === NONE ? null : form.caregiver),
      })
      setStartedAt(Date.now())
      setStep(2)
    }
  }

  function finish() {
    toast.success(`${form.id} terhubung`)
    onClose()
    navigate(detailPath(form.id))
  }

  return (
    <div className="grid gap-4">
      <DialogHeader>
        <DialogTitle>Hubungkan Gelang</DialogTitle>
        <DialogDescription>Daftar gelang, atur firmware, lalu tunggu sinyal.</DialogDescription>
      </DialogHeader>

      <ol className="flex items-center gap-2 text-xs" aria-label="Langkah">
        {STEPS.map((label, i) => (
          <li key={label} className="flex flex-1 items-center gap-2" aria-current={i === step ? 'step' : undefined}>
            <span
              className={cn(
                'grid size-6 shrink-0 place-items-center rounded-full border text-[11px] font-semibold',
                i < step ? 'border-primary bg-primary text-primary-foreground' : i === step ? 'border-primary text-primary' : 'text-muted-foreground',
              )}
            >
              {i < step ? <Check className="size-3.5" /> : i + 1}
            </span>
            <span className={cn('truncate', i === step ? 'font-medium' : 'text-muted-foreground')}>{label}</span>
          </li>
        ))}
      </ol>

      <div className="max-h-[55vh] overflow-y-auto">
        {step === 0 && <StepDetails form={form} setForm={setForm} errors={errors} fixedCaregiver={fixedCaregiver} />}
        {step === 1 && <StepGuide deviceId={form.id} />}
        {step === 2 && <StepWait deviceId={form.id} startedAt={startedAt} />}
      </div>

      <DialogFooter>
        {step < 2 ? (
          <>
            <Button type="button" variant="outline" onClick={step === 0 ? onClose : () => setStep(0)}>
              {step === 0 ? 'Batal' : 'Kembali'}
            </Button>
            <Button type="button" onClick={next}>
              {step === 0 ? 'Lanjut' : 'Tunggu Sinyal'}
            </Button>
          </>
        ) : state === 'connected' ? (
          <Button type="button" onClick={finish}>
            Selesai
          </Button>
        ) : (
          <>
            <Button type="button" variant="outline" onClick={onClose}>
              Tutup
            </Button>
            {state === 'failed' && (
              <Button type="button" onClick={() => setStartedAt(Date.now())}>
                Coba lagi
              </Button>
            )}
          </>
        )}
      </DialogFooter>
    </div>
  )
}

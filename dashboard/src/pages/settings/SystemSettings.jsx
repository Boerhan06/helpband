import { RotateCcw } from 'lucide-react'
import { useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import ConfirmDialog from '../../components/ConfirmDialog'
import { FormField, TextInput } from '../../components/FormField'
import { useData } from '../../context/useData'
import { BPM_HIGH, BPM_LOW, OFFLINE_TIMEOUT_S } from '../../utils/format'
import SettingsSection from './SettingsSection'
import SwitchRow from './SwitchRow'

// [kunci, label, min, maks, satuan]
const NUMBERS = [
  ['bpmLow', 'Batas bawah BPM', 30, 100, 'BPM'],
  ['bpmHigh', 'Batas atas BPM', 80, 220, 'BPM'],
  ['offlineTimeoutS', 'Timeout offline', 10, 600, 'detik'],
  ['simIntervalS', 'Interval simulator', 1, 60, 'detik'],
]

const fromSettings = (s) => ({
  bpmLow: String(s.bpmLow ?? BPM_LOW),
  bpmHigh: String(s.bpmHigh ?? BPM_HIGH),
  offlineTimeoutS: String(s.offlineTimeoutS ?? OFFLINE_TIMEOUT_S),
  simIntervalS: String((s.simIntervalMs ?? 2000) / 1000),
  simRunning: s.simRunning !== false,
  simRandomSos: s.simRandomSos !== false,
  maintenance: !!s.maintenance,
})

function validate(form, demo) {
  const errors = {}
  for (const [key, label, min, max] of NUMBERS) {
    if (key === 'simIntervalS' && !demo) continue
    const n = Number(form[key])
    if (form[key] === '' || !Number.isInteger(n) || n < min || n > max) errors[key] = `${label} harus bilangan bulat ${min}–${max}.`
  }
  if (!errors.bpmLow && !errors.bpmHigh && Number(form.bpmLow) >= Number(form.bpmHigh)) {
    errors.bpmHigh = 'Batas atas harus lebih besar dari batas bawah.'
  }
  return errors
}

// Pengaturan khusus admin. Disimpan di localStorage browser ini (tidak ditulis ke Firebase).
export default function SystemSettings() {
  const [version, setVersion] = useState(0)
  return (
    <div className="grid gap-8">
      <SystemForm key={version} />
      <ResetCard onReset={() => setVersion((v) => v + 1)} />
    </div>
  )
}

function SystemForm() {
  const { settings, setSettings, simulator } = useData()
  const demo = simulator.available
  const [form, setForm] = useState(() => fromSettings(settings))
  const [errors, setErrors] = useState({})
  const setValue = (key) => (value) => {
    setForm((f) => ({ ...f, [key]: value }))
    setErrors((x) => ({ ...x, [key]: undefined }))
  }

  function save() {
    const found = validate(form, demo)
    setErrors(found)
    if (Object.keys(found).length) return toast.error('Periksa lagi isian yang ditandai')
    setSettings({
      bpmLow: Number(form.bpmLow),
      bpmHigh: Number(form.bpmHigh),
      offlineTimeoutS: Number(form.offlineTimeoutS),
      maintenance: form.maintenance,
      ...(demo && {
        simIntervalMs: Number(form.simIntervalS) * 1000,
        simRunning: form.simRunning,
        simRandomSos: form.simRandomSos,
      }),
    })
    toast.success(form.maintenance ? 'Pengaturan sistem disimpan. Mode pemeliharaan aktif.' : 'Pengaturan sistem disimpan')
  }

  const hint = {
    bpmLow: 'Batas minimal BPM normal.',
    bpmHigh: 'Batas maksimal BPM normal.',
    offlineTimeoutS: 'Batas waktu dianggap offline.',
    simIntervalS: demo ? 'Jeda pembaruan data demo.' : 'Khusus mode demo.',
  }

  return (
    <SettingsSection
      title="Sistem"
      description="Batas BPM, timeout, dan pengaturan lanjutan."
      onSubmit={save}
      saveLabel="Simpan"
    >
      <div className="grid gap-4 sm:grid-cols-2">
        {NUMBERS.map(([key, label, min, max, unit]) => (
          <div key={key} className="grid content-start gap-1.5">
            <FormField id={`s-${key}`} label={`${label} (${unit})`} error={errors[key]}>
              <TextInput
                id={`s-${key}`}
                type="number"
                inputMode="numeric"
                min={min}
                max={max}
                value={form[key]}
                error={errors[key]}
                disabled={key === 'simIntervalS' && !demo}
                onChange={(e) => setValue(key)(e.target.value)}
              />
            </FormField>
            <p className="text-xs text-muted-foreground">{hint[key]}</p>
          </div>
        ))}
      </div>

      <details className="rounded-lg border p-4">
        <summary className="cursor-pointer text-sm font-medium">Pengaturan Lanjutan (Simulator & Pemeliharaan)</summary>
        <div className="mt-4 grid gap-4">
          <div className="grid gap-3">
            <h3 className="text-xs font-medium uppercase tracking-wide text-muted-foreground">Simulator {demo ? '' : '(mode demo)'}</h3>
            <SwitchRow
              id="s-sim"
              label="Jalankan simulator"
              description="Perbarui BPM & baterai otomatis."
              checked={demo && form.simRunning}
              onChange={setValue('simRunning')}
              disabled={!demo}
            />
            <SwitchRow
              id="s-random"
              label="SOS acak"
              description="Simulasi SOS berkala tiap ±3 menit."
              checked={demo && form.simRandomSos}
              onChange={setValue('simRandomSos')}
              disabled={!demo}
            />
          </div>

          <div className="grid gap-3">
            <h3 className="text-xs font-medium uppercase tracking-wide text-muted-foreground">Pemeliharaan</h3>
            <SwitchRow
              id="s-maintenance"
              label="Mode pemeliharaan"
              description="Tutup akses penanggap sementara (tampil halaman 503)."
              checked={form.maintenance}
              onChange={setValue('maintenance')}
            />
          </div>
        </div>
      </details>
    </SettingsSection>
  )
}

function ResetCard({ onReset }) {
  const { mode, resetDemoData } = useData()
  const [open, setOpen] = useState(false)
  const demo = mode === 'demo'
  const [title, body] = demo
    ? ['Reset Demo', 'Kembalikan seluruh data ke kondisi awal.']
    : ['Hapus Lokal', 'Hapus data lokal browser ini. Data Firebase tetap aman.']

  return (
    <section aria-labelledby="reset-title" className="grid gap-3 rounded-lg border border-crit/40 p-4">
      <div>
        <h3 id="reset-title" className="font-medium">
          {title}
        </h3>
        <p className="text-sm text-muted-foreground">{body} Tidak bisa dibatalkan.</p>
      </div>
      <div>
        <Button type="button" variant="outline" className="cursor-pointer text-crit hover:text-crit" onClick={() => setOpen(true)}>
          <RotateCcw /> {title}
        </Button>
      </div>
      <ConfirmDialog
        open={open}
        title={`${title}?`}
        description={`${body} Semua perubahan yang sudah kamu buat akan hilang.`}
        confirmLabel={title}
        onConfirm={() => {
          resetDemoData()
          onReset()
          toast.success(demo ? 'Data demo dikembalikan ke awal' : 'Data lokal dihapus')
        }}
        onClose={() => setOpen(false)}
      />
    </section>
  )
}

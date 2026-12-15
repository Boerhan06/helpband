import { Wifi } from 'lucide-react'
import CopyField from './CopyField'
import { DEVICE_FIELDS, EVENT_FIELDS, exampleDevice, firebaseUrl } from './firmware'

// Langkah 2: yang perlu diisi tim Engineer di firmware gelang.
export default function StepGuide({ deviceId }) {
  return (
    <div className="grid gap-4 text-sm">
      <p className="text-muted-foreground">
        Salin konfigurasi berikut ke firmware ESP32-S3.
      </p>
      <CopyField label="DEVICE_ID" value={deviceId} />
      <CopyField label="URL Firebase RTDB" value={firebaseUrl()} placeholder="Atur VITE_FB_DATABASE_URL di .env" />
      <p className="flex items-center gap-2 rounded-md bg-high-soft px-3 py-2 text-xs text-high">
        <Wifi size={15} className="shrink-0" />
        <span>Wajib Wi-Fi <strong>2,4 GHz</strong> (ESP32 tidak mendukung 5 GHz).</span>
      </p>
      <details className="rounded-md border p-3">
        <summary className="cursor-pointer font-medium">Skema field JSON</summary>
        <div className="mt-3 grid gap-3">
          <FieldList title={`devices/${deviceId}`} rows={DEVICE_FIELDS} />
          <FieldList title={`sos_events/${deviceId}/<idKejadian>`} rows={EVENT_FIELDS} />
          <CopyField label="Contoh isi devices/" value={exampleDevice(deviceId)} multiline />
        </div>
      </details>
    </div>
  )
}

function FieldList({ title, rows }) {
  return (
    <div>
      <p className="mb-1 font-mono text-xs font-medium">{title}</p>
      <dl className="grid gap-1 text-xs">
        {rows.map(([k, v]) => (
          <div key={k} className="flex gap-2">
            <dt className="shrink-0 font-mono">{k}</dt>
            <dd className="text-muted-foreground">{v}</dd>
          </div>
        ))}
      </dl>
    </div>
  )
}

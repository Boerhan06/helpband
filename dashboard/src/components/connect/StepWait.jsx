import { CircleCheck, CircleX, Loader2 } from 'lucide-react'
import { useData } from '../../context/useData'
import { useNow } from '../../hooks/useNow'
import { formatBpm } from '../../utils/format'
import { WAIT_LIMIT_MS, connectionTips, waitState } from './connection'

export default function StepWait({ deviceId, startedAt }) {
  const now = useNow()
  const { devices, mode, connection, connectionError } = useData()
  const d = devices[deviceId]
  const state = waitState(d, startedAt, now, connection)
  const left = Math.max(0, Math.ceil((WAIT_LIMIT_MS - (now - startedAt)) / 1000))

  if (state === 'connected') {
    return (
      <div role="status" className="grid justify-items-center gap-2 py-4 text-center">
        <CircleCheck size={44} className="text-ok" />
        <p className="text-lg font-semibold">Terhubung</p>
        <p className="text-sm text-muted-foreground">
          {deviceId} · {formatBpm(d.bpm, d.bpm_valid)} BPM · {d.battery_pct == null ? 'Tanpa ADC' : `${d.battery_pct}%`}
        </p>
      </div>
    )
  }

  if (state === 'failed') {
    return (
      <div role="alert" className="grid gap-3">
        <div className="grid justify-items-center gap-2 py-2 text-center">
          <CircleX size={44} className="text-crit" />
          <p className="text-lg font-semibold">Gagal terhubung</p>
          <p className="text-sm text-muted-foreground">
            {connection === 'error'
              ? `Firebase tidak bisa dibaca${connectionError ? `: ${connectionError}` : '.'}`
              : `Belum ada data dari ${deviceId} selama 60 detik.`}
          </p>
        </div>
        <Tips mode={mode} />
        <p className="text-xs text-muted-foreground">Gelang tetap terdaftar. Uji lagi di halaman perangkat.</p>
      </div>
    )
  }

  return (
    <div role="status" aria-live="polite" className="grid justify-items-center gap-2 py-4 text-center">
      <Loader2 size={44} className="text-primary motion-safe:animate-spin" />
      <p className="text-lg font-semibold">Menunggu sinyal…</p>
      <p className="text-sm text-muted-foreground">
        Nyalakan gelang. Memantau <span className="font-mono">devices/{deviceId}</span>.
      </p>
      <p className="text-xs text-muted-foreground tabular-nums">Sisa {left} dtk</p>
      {mode === 'demo' && <p className="text-xs text-muted-foreground">Mode demo: tersambung otomatis ±5 dtk.</p>}
    </div>
  )
}

export function Tips({ mode }) {
  return (
    <ul className="grid list-disc gap-1 rounded-md border p-3 pl-7 text-sm">
      {connectionTips(mode).map((t) => (
        <li key={t}>{t}</li>
      ))}
    </ul>
  )
}

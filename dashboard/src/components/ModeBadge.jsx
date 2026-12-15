import { cn } from 'cn'
import { useData } from '../context/useData'

const STATES = {
  demo: { label: 'Demo', dot: 'bg-high', hint: 'Mode simulasi data.' },
  connecting: { label: 'Menghubungkan…', dot: 'bg-offline', hint: 'Menunggu sinyal Firebase.' },
  connected: { label: 'Live', dot: 'bg-ok', hint: 'Terhubung ke Firebase RTDB.' },
  error: { label: 'Error', dot: 'bg-crit', hint: 'Koneksi Firebase gagal.' },
}

// Label sumber data di header: mode demo atau status koneksi Firebase.
export default function ModeBadge({ className }) {
  const { connection, connectionError } = useData()
  const s = STATES[connection] || STATES.demo
  return (
    <span
      title={connectionError ? `${s.hint} ${connectionError}` : s.hint}
      className={cn(
        'inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-xs font-medium whitespace-nowrap',
        className,
      )}
    >
      <span className={cn('size-2 rounded-full', s.dot)} aria-hidden="true" />
      {s.label}
    </span>
  )
}

import { LayoutGrid, List, SearchX } from 'lucide-react'
import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { Input } from '@/components/ui/input'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'
import { cn } from 'cn'
import DeviceCard from '../../components/DeviceCard'
import EmptyState from '../../components/EmptyState'
import { useData } from '../../context/useData'
import { useNow } from '../../hooks/useNow'
import { formatBpm, timeAgo, urgencyStyle } from '../../utils/format'
import { sosState } from '../../utils/status'

const FILTERS = {
  all: { label: 'Semua', fn: () => true },
  sos: { label: 'SOS', fn: (d) => d?.sos_active },
  offline: { label: 'Offline', fn: (d) => d?.status !== 'ONLINE' },
  battery: { label: 'Baterai <20%', fn: (d) => d?.battery_pct != null && d.battery_pct < 20 },
}

// Monitoring Gelang: semua gelang secara live, tampilan grid atau tabel. Klik → detail.
export default function MonitoringPage() {
  useNow()
  const { deviceIds, devices, wearerOf, pendingOf, caregiverOf } = useData()
  const navigate = useNavigate()
  const [view, setView] = useState('grid')
  const [filter, setFilter] = useState('all')
  const [query, setQuery] = useState('')

  const q = query.trim().toLowerCase()
  const shown = deviceIds.filter(
    (id) => FILTERS[filter].fn(devices[id]) && (!q || `${id} ${wearerOf(id)}`.toLowerCase().includes(q)),
  )

  return (
    <div className="grid gap-3">
      <div className="flex flex-wrap items-center gap-2">
        <Input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Cari…" aria-label="Cari gelang" className="h-8 w-full sm:w-52" />
        <div role="group" aria-label="Saring gelang" className="flex flex-wrap gap-1">
          {Object.entries(FILTERS).map(([key, f]) => {
            const n = deviceIds.filter((id) => f.fn(devices[id])).length
            return (
              <button
                key={key}
                type="button"
                aria-pressed={filter === key}
                onClick={() => setFilter(key)}
                className={cn(
                  'h-8 cursor-pointer rounded-md border px-3 text-xs font-medium',
                  filter === key ? 'border-primary bg-primary text-primary-foreground' : 'hover:bg-muted',
                )}
              >
                {f.label} <span className="tabular-nums opacity-80">{n}</span>
              </button>
            )
          })}
        </div>
        <div role="group" aria-label="Tampilan" className="ml-auto flex rounded-md border p-0.5">
          {[
            ['grid', LayoutGrid, 'Grid'],
            ['table', List, 'Tabel'],
          ].map(([key, Icon, label]) => (
            <button
              key={key}
              type="button"
              aria-pressed={view === key}
              onClick={() => setView(key)}
              className={cn('flex cursor-pointer items-center gap-1.5 rounded px-2.5 py-1 text-xs font-medium', view === key ? 'bg-muted' : 'text-muted-foreground')}
            >
              <Icon size={14} /> {label}
            </button>
          ))}
        </div>
      </div>

      {shown.length === 0 ? (
        <section className="rounded-xl border bg-card">
          <EmptyState icon={SearchX} title="Tidak ada gelang">Tidak ada gelang yang cocok dengan saringan.</EmptyState>
        </section>
      ) : view === 'grid' ? (
        <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
          {shown.map((id) => (
            <DeviceCard key={id} deviceId={id} />
          ))}
        </div>
      ) : (
        <div className="overflow-x-auto rounded-xl border bg-card">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Gelang</TableHead>
                <TableHead>Status</TableHead>
                <TableHead>BPM</TableHead>
                <TableHead>Baterai</TableHead>
                <TableHead>Urgensi</TableHead>
                <TableHead>Penanggap</TableHead>
                <TableHead>Terakhir terlihat</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {shown.map((id) => {
                const d = devices[id]
                const s = sosState(d, pendingOf(id))
                return (
                  <TableRow key={id} className="cursor-pointer" onClick={() => navigate(`/admin/gelang/${id}`)}>
                    <TableCell>
                      <button type="button" className="cursor-pointer text-left leading-tight hover:underline" onClick={() => navigate(`/admin/gelang/${id}`)}>
                        <span className="block font-medium">{wearerOf(id)}</span>
                        <span className="block font-mono text-xs text-muted-foreground">{id}</span>
                      </button>
                    </TableCell>
                    <TableCell className={cn('font-medium', s.tone === 'crit' && 'text-crit', s.tone === 'high' && 'text-high', s.tone === 'neutral' && 'text-offline')}>
                      {s.label}
                    </TableCell>
                    <TableCell className="tabular-nums">{formatBpm(d?.bpm, d?.bpm_valid)}</TableCell>
                    <TableCell className="tabular-nums">{d?.battery_pct == null ? 'N/A' : `${d.battery_pct}%`}</TableCell>
                    <TableCell>{urgencyStyle(d?.urgency).label}</TableCell>
                    <TableCell>{caregiverOf(id)?.name || <span className="text-high">Belum ditugaskan</span>}</TableCell>
                    <TableCell className="whitespace-nowrap">{d?.last_seen_ms ? timeAgo(d.last_seen_ms) : '—'}</TableCell>
                  </TableRow>
                )
              })}
            </TableBody>
          </Table>
        </div>
      )}
    </div>
  )
}

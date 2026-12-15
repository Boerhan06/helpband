import { HeartPulse } from 'lucide-react'
import { useState } from 'react'
import { Card, CardAction, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { cn } from 'cn'
import CompassCard from '../CompassCard'
import EmptyState from '../EmptyState'
import { useData } from '../../context/useData'
import { useNow } from '../../hooks/useNow'
import { RANGES, bpmStats, rangeHistory } from '../../data/bpmRange'
import { formatBpm } from '../../utils/format'
import { useBpmLimits } from '../../hooks/useBpmLimits'
import BpmRangeChart from './BpmRangeChart'

// Tab Analitik: grafik BPM dengan rentang live / 1 jam / 24 jam, dan orientasi gelang.
export default function AnalyticsTab({ deviceId, device, events, bpmHistory }) {
  const now = useNow()
  const { mode } = useData()
  const { lo, hi } = useBpmLimits()
  const [range, setRange] = useState('live')
  // Mode firebase hanya punya nilai terakhir, jadi rentang panjang belum tersedia.
  const longAvailable = mode === 'demo'
  const data = range === 'live' ? bpmHistory : rangeHistory(deviceId, device, events, now, range)
  const stats = bpmStats(data)

  return (
    <div className="grid gap-3 lg:h-full lg:min-h-110 lg:grid-cols-12">
      <Card data-chart className="min-h-0 gap-3 py-4 shadow-none lg:col-span-8">
        <CardHeader className="px-4">
          <CardTitle className="flex items-center gap-2 font-medium">
            <HeartPulse size={16} className="text-muted-foreground" /> Detak jantung
          </CardTitle>
          <CardDescription>Normal {lo}–{hi} BPM</CardDescription>
          <CardAction>
            <div role="group" aria-label="Rentang waktu" className="flex rounded-md border p-0.5">
              {Object.entries(RANGES).map(([key, r]) => {
                const disabled = key !== 'live' && !longAvailable
                return (
                  <button
                    key={key}
                    type="button"
                    aria-pressed={range === key}
                    disabled={disabled}
                    title={disabled ? 'Firebase hanya menyimpan nilai terakhir; riwayat panjang belum tersedia.' : undefined}
                    onClick={() => setRange(key)}
                    className={cn(
                      'cursor-pointer rounded px-2.5 py-1 text-xs font-medium disabled:cursor-not-allowed disabled:opacity-40',
                      range === key ? 'bg-primary text-primary-foreground' : 'text-muted-foreground hover:text-foreground',
                    )}
                  >
                    {r.label}
                  </button>
                )
              })}
            </div>
          </CardAction>
        </CardHeader>
        <CardContent className="flex min-h-0 flex-1 flex-col gap-3 px-4">
          <dl className="grid grid-cols-4 gap-2 text-sm">
            <Stat label="Sekarang" value={formatBpm(device?.bpm, device?.bpm_valid)} />
            <Stat label="Minimum" value={stats?.min ?? '—'} />
            <Stat label="Rata-rata" value={stats?.avg ?? '—'} />
            <Stat label="Maksimum" value={stats?.max ?? '—'} />
          </dl>
          <div className="h-64 min-h-0 lg:h-auto lg:flex-1">
            {stats ? (
              <BpmRangeChart data={data} withDate={range === '24j'} />
            ) : (
              <EmptyState icon={HeartPulse} title="Belum ada data BPM" />
            )}
          </div>
          <p className="text-xs text-muted-foreground">
            {range === 'live'
              ? `${data.length} data live`
              : `${RANGES[range].label} · contoh`}
          </p>
        </CardContent>
      </Card>
      <div className="min-h-0 lg:col-span-4 [&>*]:h-full">
        <CompassCard device={device} />
      </div>
    </div>
  )
}

function Stat({ label, value }) {
  return (
    <div className="rounded-md bg-muted/60 px-3 py-2">
      <dt className="text-xs text-muted-foreground">{label}</dt>
      <dd className="text-lg font-semibold tabular-nums">{value}</dd>
    </div>
  )
}

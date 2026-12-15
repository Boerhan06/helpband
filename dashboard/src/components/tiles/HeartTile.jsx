import { HeartPulse } from 'lucide-react'
import HeartLine from '../HeartLine'
import Tile, { TileValue } from '../Tile'
import { formatBpm } from '../../utils/format'
import { useBpmLimits } from '../../hooks/useBpmLimits'

function bpmStatus(device, { lo, hi, isOut }) {
  if (device?.bpm == null) return ['Belum ada data']
  if (device.status !== 'ONLINE') {
    return [device.bpm_valid ? 'Data terakhir' : 'Offline']
  }
  if (!device.bpm_valid) return ['Sensor error', 'text-high']
  if (isOut(device.bpm)) return [`Di luar ${lo}–${hi}`, 'text-crit']
  return ['Normal', 'text-ok']
}

function summary(values) {
  const avg = Math.round(values.reduce((a, b) => a + b, 0) / values.length)
  return [
    ['Min', Math.min(...values)],
    ['Rata-rata', avg],
    ['Maks', Math.max(...values)],
  ]
}

// Kartu terbesar: angka BPM + garis 30 data terakhir + ringkasannya.
export default function HeartTile({ device, bpmHistory, className }) {
  const [status, tone] = bpmStatus(device, useBpmLimits())
  const points = bpmHistory.slice(-30)
  const values = points.map((p) => p.bpm)
  const live = device?.status === 'ONLINE' && device.bpm_valid

  return (
    <Tile
      to="/detak-jantung"
      icon={HeartPulse}
      label="Detak jantung"
      status={status}
      statusTone={tone}
      visual
      className={className}
    >
      <div className="flex h-full items-center gap-4 sm:gap-6">
        <div className="shrink-0">
          <TileValue unit="BPM" className="text-5xl sm:text-6xl">
            {formatBpm(device?.bpm, device?.bpm_valid)}
          </TileValue>
          {values.length > 0 && (
            <dl className="mt-2 flex gap-3 text-xs leading-none tabular-nums">
              {summary(values).map(([label, value]) => (
                <div key={label} className="flex gap-1">
                  <dt className="text-muted-foreground">{label}</dt>
                  <dd className="font-medium">{value}</dd>
                </div>
              ))}
            </dl>
          )}
        </div>
        <div className="h-full min-w-0 flex-1 pr-1.5">
          <HeartLine points={points} faded={!live} />
        </div>
      </div>
    </Tile>
  )
}

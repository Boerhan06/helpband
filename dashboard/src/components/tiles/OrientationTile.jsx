import { Compass } from 'lucide-react'
import Tile, { TileValue } from '../Tile'
import { compassLabel } from '../../utils/format'

const TICKS = Array.from({ length: 24 }, (_, i) => i * 15)
const POINTS = [
  ['U', 50, 25],
  ['T', 80, 54],
  ['S', 50, 83],
  ['B', 20, 54],
]
const deg = (v) => (v == null ? '—' : `${Math.round(v)}°`)

// Kompas kecil + heading, roll, dan pitch.
export default function OrientationTile({ device, className }) {
  const imuFault = device?.status === 'ONLINE' && device?.imu_valid === false
  const heading = imuFault ? null : device?.heading_deg
  const status = imuFault
    ? 'Sensor error'
    : heading == null
      ? 'Belum ada data'
      : compassLabel(device.compass_dir)

  return (
    <Tile
      to="/orientasi"
      icon={Compass}
      label="Orientasi"
      status={status}
      statusTone={imuFault ? 'text-high' : undefined}
      visual
      className={imuFault ? `border-high/40 ${className}` : className}
    >
      <div className="flex h-full items-center gap-4">
        <MiniCompass heading={heading} />
        <TileValue>{deg(heading)}</TileValue>
        <dl className="ml-auto grid gap-2 text-sm">
          <Tilt label="Roll" value={imuFault ? null : device?.roll_deg} />
          <Tilt label="Pitch" value={imuFault ? null : device?.pitch_deg} />
        </dl>
      </div>
    </Tile>
  )
}

function MiniCompass({ heading }) {
  return (
    <svg viewBox="0 0 100 100" className="aspect-square h-full max-h-28 shrink-0" aria-hidden="true">
      <circle cx="50" cy="50" r="48" fill="var(--muted)" />
      {TICKS.map((a) => (
        <line
          key={a}
          x1="50"
          x2="50"
          y1="4"
          y2={a % 90 === 0 ? 12 : 8}
          stroke="var(--muted-foreground)"
          strokeWidth={a % 90 === 0 ? 2.5 : 1.2}
          transform={`rotate(${a} 50 50)`}
        />
      ))}
      {POINTS.map(([t, x, y]) => (
        <text key={t} x={x} y={y} fill="var(--muted-foreground)" fontSize="11" textAnchor="middle">
          {t}
        </text>
      ))}
      {heading != null && (
        <g transform={`rotate(${heading} 50 50)`}>
          <path d="M50 28 L57 50 L43 50 Z" fill="var(--chart-1)" />
          <path d="M50 72 L57 50 L43 50 Z" fill="var(--chart-1)" opacity="0.3" />
        </g>
      )}
      <circle cx="50" cy="50" r="4" fill="var(--card)" stroke="var(--chart-1)" strokeWidth="2" />
    </svg>
  )
}

// Garis ikut miring sesuai sudut.
function Tilt({ label, value }) {
  return (
    <div className="flex items-center gap-2">
      <span className="grid size-7 place-items-center rounded-full bg-muted">
        <span
          className="h-0.5 w-5 rounded bg-chart-1"
          style={{ transform: `rotate(${value ?? 0}deg)` }}
        />
      </span>
      <div className="leading-tight">
        <dt className="text-xs text-muted-foreground">{label}</dt>
        <dd className="font-medium tabular-nums">{deg(value)}</dd>
      </div>
    </div>
  )
}

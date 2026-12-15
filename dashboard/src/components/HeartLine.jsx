import { useId } from 'react'
import { formatClock } from '../utils/format'
import { useBpmLimits } from '../hooks/useBpmLimits'

const W = 300
const H = 100

// Garis detak jantung di atas pita zona normal 50–110; bagian di luar batas berwarna merah.
// points: [{ t, bpm }]
export default function HeartLine({ points, faded = false }) {
  const id = useId()
  const { lo: BPM_LOW, hi: BPM_HIGH, isOut } = useBpmLimits()
  const values = points.map((p) => p.bpm)
  if (values.length < 2) {
    return (
      <p className="grid h-full place-items-center text-sm text-muted-foreground">
        Menunggu data BPM
      </p>
    )
  }

  const lo = Math.min(BPM_LOW - 8, ...values)
  const hi = Math.max(BPM_HIGH + 12, ...values)
  const y = (v) => H - ((v - lo) / (hi - lo)) * H
  const x = (i) => (i / (values.length - 1)) * W
  const line = values.map((v, i) => `${x(i)},${y(v)}`).join(' ')
  const last = values[values.length - 1]
  const [top, bottom] = [y(BPM_HIGH), y(BPM_LOW)]

  return (
    <div className={`flex h-full flex-col gap-1 ${faded ? 'opacity-60' : ''}`}>
      <div className="relative min-h-0 flex-1">
        <svg
          viewBox={`0 0 ${W} ${H}`}
          preserveAspectRatio="none"
          className="absolute inset-0 size-full overflow-visible"
          role="img"
          aria-label={`Tren ${values.length} data BPM, terakhir ${last}`}
        >
          <defs>
            {/* Warna mengikuti ketinggian: merah di atas 110 dan di bawah 50 */}
            <linearGradient id={id} gradientUnits="userSpaceOnUse" x1="0" x2="0" y1="0" y2={H}>
              <stop offset={top / H} stopColor="var(--chart-out)" />
              <stop offset={top / H} stopColor="var(--chart-1)" />
              <stop offset={bottom / H} stopColor="var(--chart-1)" />
              <stop offset={bottom / H} stopColor="var(--chart-out)" />
            </linearGradient>
          </defs>
          <rect x="0" y={top} width={W} height={bottom - top} fill="var(--chart-1)" opacity="0.1" />
          {[top, bottom].map((v) => (
            <line
              key={v}
              x1="0"
              x2={W}
              y1={v}
              y2={v}
              stroke="var(--muted-foreground)"
              strokeOpacity="0.5"
              strokeDasharray="3 4"
              vectorEffect="non-scaling-stroke"
            />
          ))}
          <polyline
            points={line}
            fill="none"
            stroke={`url(#${id})`}
            strokeWidth="2.5"
            strokeLinejoin="round"
            strokeLinecap="round"
            vectorEffect="non-scaling-stroke"
          />
        </svg>

        {[BPM_HIGH, BPM_LOW].map((v) => (
          <span
            key={v}
            className="absolute left-0 -translate-y-1/2 rounded-sm bg-card px-1 text-[11px] leading-none text-muted-foreground tabular-nums"
            style={{ top: `${y(v)}%` }}
          >
            {v}
          </span>
        ))}
        <span
          className="absolute right-0 size-2.5 translate-x-1/2 -translate-y-1/2 rounded-full ring-2 ring-card"
          style={{
            top: `${y(last)}%`,
            background: isOut(last) ? 'var(--chart-out)' : 'var(--chart-1)',
          }}
        />
      </div>
      <p className="flex justify-between text-[11px] leading-none text-muted-foreground tabular-nums">
        <span>{formatClock(points[0].t)}</span>
        <span className="hidden sm:inline">{values.length} data terakhir</span>
        <span>{formatClock(points[points.length - 1].t)}</span>
      </p>
    </div>
  )
}

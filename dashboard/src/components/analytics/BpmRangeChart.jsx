import {
  CartesianGrid,
  Line,
  LineChart,
  ReferenceArea,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts'
import { getTimeZone } from '../../utils/format'
import { useBpmLimits } from '../../hooks/useBpmLimits'

const C = {
  line: 'var(--chart-1)',
  out: 'var(--chart-out)',
  band: 'var(--muted)',
  axis: 'var(--muted-foreground)',
  grid: 'var(--border)',
  surface: 'var(--card)',
}

const clock = (t, withDate) =>
  new Date(t).toLocaleString('id-ID', {
    ...(withDate && { day: 'numeric', month: 'short' }),
    hour: '2-digit',
    minute: '2-digit',
    timeZone: getTimeZone(),
  })

function Tip({ active, payload, withDate }) {
  const { isOut } = useBpmLimits()
  const p = payload?.[0]?.payload
  if (!active || !p) return null
  return (
    <div className="rounded-md border bg-popover px-2.5 py-1.5 text-xs shadow-md">
      <p className="text-muted-foreground">{clock(p.t, withDate)}</p>
      {p.bpm == null ? (
        <p className="font-medium">Tidak ada data</p>
      ) : (
        <p className="font-medium tabular-nums">
          {p.bpm} BPM{isOut(p.bpm) && <span className="text-crit"> · di luar batas</span>}
        </p>
      )}
    </div>
  )
}

// Bagian di luar batas digambar sebagai garis merah di atas garis hijau. Titik yang
// berdiri sendiri (tetangganya normal) tidak membentuk garis, jadi diberi penanda.
const withOut = (data, isOut) =>
  data.map((d) => ({ ...d, out: d.bpm != null && isOut(d.bpm) ? d.bpm : null }))

function outDot({ cx, cy, index }, rows) {
  const d = rows[index]
  if (d?.out == null || rows[index - 1]?.out != null || rows[index + 1]?.out != null) return null
  return <circle key={`out-${index}`} cx={cx} cy={cy} r={4} fill={C.out} stroke={C.surface} strokeWidth={2} />
}

// Garis BPM satu seri dengan pita normal (batas dari Pengaturan > Sistem). Celah = tidak ada data.
export default function BpmRangeChart({ data: raw, withDate = false }) {
  const { lo: BPM_LOW, hi: BPM_HIGH, isOut } = useBpmLimits()
  const data = withOut(raw, isOut)
  const values = data.map((d) => d.bpm).filter((v) => v != null)
  const lo = Math.min(BPM_LOW - 10, ...values)
  const hi = Math.max(BPM_HIGH + 10, ...values)

  return (
    <ResponsiveContainer width="100%" height="100%">
      <LineChart data={data} margin={{ top: 8, right: 12, bottom: 0, left: -12 }}>
        <CartesianGrid vertical={false} stroke={C.grid} strokeDasharray="2 4" />
        <ReferenceArea y1={BPM_LOW} y2={BPM_HIGH} fill={C.band} fillOpacity={0.6} ifOverflow="hidden" />
        <ReferenceLine y={BPM_HIGH} stroke={C.axis} strokeDasharray="4 4" label={{ value: `${BPM_HIGH}`, position: 'insideTopLeft', fill: C.axis, fontSize: 11 }} />
        <ReferenceLine y={BPM_LOW} stroke={C.axis} strokeDasharray="4 4" label={{ value: `${BPM_LOW}`, position: 'insideBottomLeft', fill: C.axis, fontSize: 11 }} />
        <XAxis
          dataKey="t"
          type="number"
          scale="time"
          domain={['dataMin', 'dataMax']}
          tickFormatter={(t) => clock(t, withDate)}
          tick={{ fill: C.axis, fontSize: 11 }}
          tickLine={false}
          axisLine={{ stroke: C.grid }}
          minTickGap={40}
        />
        <YAxis domain={[Math.floor(lo / 10) * 10, Math.ceil(hi / 10) * 10]} tick={{ fill: C.axis, fontSize: 11 }} tickLine={false} axisLine={false} width={44} />
        <Tooltip content={<Tip withDate={withDate} />} cursor={{ stroke: C.axis, strokeDasharray: '3 3' }} />
        <Line
          type="monotone"
          dataKey="bpm"
          stroke={C.line}
          strokeWidth={2}
          dot={false}
          activeDot={{ r: 5, stroke: C.surface, strokeWidth: 2 }}
          connectNulls={false}
          isAnimationActive={false}
        />
        <Line
          type="monotone"
          dataKey="out"
          stroke={C.out}
          strokeWidth={2}
          dot={(props) => outDot(props, data)}
          activeDot={false}
          connectNulls={false}
          isAnimationActive={false}
          legendType="none"
        />
      </LineChart>
    </ResponsiveContainer>
  )
}

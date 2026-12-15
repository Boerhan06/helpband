import { Bar, BarChart, CartesianGrid, LabelList, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'

const C = { bar: 'var(--chart-1)', axis: 'var(--muted-foreground)', grid: 'var(--border)', cursor: 'var(--muted)' }

function Tip({ active, payload, format }) {
  const p = payload?.[0]
  if (!active || !p) return null
  return (
    <div className="rounded-md border bg-popover px-2.5 py-1.5 text-xs shadow-md">
      <p className="text-muted-foreground">{p.payload.label || p.payload.name}</p>
      <p className="font-medium tabular-nums">{format(p.value, p.payload)}</p>
    </div>
  )
}

// Batang vertikal satu seri (mis. SOS per hari).
export function DailyBars({ data }) {
  return (
    <ResponsiveContainer width="100%" height="100%">
      <BarChart data={data} margin={{ top: 16, right: 8, bottom: 0, left: -20 }}>
        <CartesianGrid vertical={false} stroke={C.grid} strokeDasharray="2 4" />
        <XAxis dataKey="label" tick={{ fill: C.axis, fontSize: 11 }} tickLine={false} axisLine={{ stroke: C.grid }} interval="preserveStartEnd" minTickGap={16} />
        <YAxis allowDecimals={false} tick={{ fill: C.axis, fontSize: 11 }} tickLine={false} axisLine={false} width={40} />
        <Tooltip cursor={{ fill: C.cursor }} content={<Tip format={(v) => `${v} kejadian SOS`} />} />
        <Bar dataKey="total" fill={C.bar} radius={[4, 4, 0, 0]} maxBarSize={28} isAnimationActive={false} />
      </BarChart>
    </ResponsiveContainer>
  )
}

// Batang horizontal dengan label nilai di ujung (mis. waktu tanggap per penanggap).
export function HorizontalBars({ data, dataKey, format, color = C.bar }) {
  return (
    <ResponsiveContainer width="100%" height="100%">
      <BarChart data={data} layout="vertical" margin={{ top: 0, right: 64, bottom: 0, left: 0 }}>
        <XAxis type="number" hide />
        <YAxis type="category" dataKey="name" tick={{ fill: C.axis, fontSize: 12 }} tickLine={false} axisLine={false} width={80} />
        <Tooltip cursor={{ fill: C.cursor }} content={<Tip format={format} />} />
        <Bar dataKey={dataKey} fill={color} radius={[0, 4, 4, 0]} maxBarSize={22} isAnimationActive={false}>
          <LabelList dataKey={dataKey} position="right" formatter={(v) => format(v)} style={{ fill: 'var(--foreground)', fontSize: 12 }} />
        </Bar>
      </BarChart>
    </ResponsiveContainer>
  )
}

import { BarChart3, CircleSlash, Download, Hand, RotateCw, Siren, Timer } from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { cn } from 'cn'
import EmptyState from '../../components/EmptyState'
import SosDonut from '../../components/SosDonut'
import { DailyBars, HorizontalBars } from '../../components/reports/charts'
import { URGENCY_META } from '../../components/sos/meta'
import { useData } from '../../context/useData'
import { downloadText, stamp, toCsv } from '../../utils/csv'
import { urgencyStyle } from '../../utils/format'
import { avgResponse, countBy, falseAlarmRatio, formatMinutes, inRange, perDay, perResponder } from '../../utils/stats'

const DAYS = 14
const pct = (r) => (r == null ? '—' : `${Math.round(r * 100)}%`)
// Bilah urgensi memakai warna status, selalu disertai ikon dan teks.
const URGENCY_BAR = { CRITICAL: 'bg-crit-solid', HIGH: 'bg-high-solid', NORMAL: 'bg-offline' }

// Laporan 14 hari terakhir untuk evaluasi sistem dan kinerja penanggap.
export default function ReportsPage() {
  const { allEvents, userName } = useData()
  const events = inRange(allEvents, DAYS)
  const daily = perDay(events, DAYS)
  const [gesture, touch] = countBy(events, 'trigger_source', ['gesture', 'touch']).map((x) => x.count)
  const urgency = countBy(events, 'urgency', ['CRITICAL', 'HIGH', 'NORMAL'])
  const responders = perResponder(events, userName)
  const avg = avgResponse(events)
  const falseRatio = falseAlarmRatio(events)

  function download() {
    const rows = [
      ...daily.map((d) => ['SOS per hari', new Date(d.day).toISOString().slice(0, 10), d.total]),
      ['Pemicu', 'Gestur', gesture],
      ['Pemicu', 'Sentuhan', touch],
      ...urgency.map((u) => ['Urgensi', urgencyStyle(u.key).label, u.count]),
      ...responders.map((r) => ['Waktu tanggap (menit)', r.name, r.avg.toFixed(1)]),
      ['Ringkasan', 'Total SOS', events.length],
      ['Ringkasan', 'Rata-rata waktu tanggap (menit)', avg == null ? '' : avg.toFixed(1)],
      ['Ringkasan', 'Rasio alarm palsu', pct(falseRatio)],
    ]
    downloadText(`laporan-sos-${stamp()}.csv`, toCsv(rows, [['Bagian', (r) => r[0]], ['Label', (r) => r[1]], ['Nilai', (r) => r[2]]]))
    toast.success('Laporan diunduh')
  }

  if (!events.length) {
    return (
      <section className="rounded-xl border bg-card">
        <EmptyState icon={BarChart3} title="Belum ada kejadian" className="py-16">Laporan muncul setelah ada kejadian SOS dalam {DAYS} hari terakhir.</EmptyState>
      </section>
    )
  }

  return (
    <div className="grid gap-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="text-sm text-muted-foreground">{DAYS} hari terakhir · {events.length} kejadian SOS</p>
        <Button size="sm" variant="outline" className="cursor-pointer" onClick={download}>
          <Download /> Unduh CSV
        </Button>
      </div>

      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <Kpi icon={Siren} label="Total SOS" value={events.length} hint={`${(events.length / DAYS).toFixed(1).replace('.', ',')} / hari`} />
        <Kpi icon={Timer} label="Waktu Tanggap" value={formatMinutes(avg)} hint="Rata-rata respons" />
        <Kpi icon={CircleSlash} label="Alarm Palsu" value={pct(falseRatio)} hint="Dari SOS selesai" />
        <Kpi icon={RotateCw} label="Pemicu Gestur" value={pct(events.length ? gesture / events.length : null)} hint={`${gesture} gestur · ${touch} sentuh`} />
      </div>

      <div className="grid gap-3 lg:grid-cols-3">
        <ChartCard title="SOS Harian" description={`${DAYS} hari terakhir`} className="lg:col-span-2">
          <div className="h-60">
            <DailyBars data={daily} />
          </div>
        </ChartCard>
        <ChartCard title="Sumber Pemicu">
          <div className="flex h-60 flex-col items-center justify-center gap-4">
            <div className="h-36">
              <SosDonut total={events.length} gesture={gesture} touch={touch} />
            </div>
            <ul className="flex gap-6 text-sm">
              <Legend color="var(--chart-1)" icon={RotateCw} label="Gestur" value={gesture} />
              <Legend color="var(--chart-2)" icon={Hand} label="Sentuhan" value={touch} />
            </ul>
          </div>
        </ChartCard>
        <ChartCard title="Distribusi Urgensi">
          <ul className="grid gap-3" aria-label="Distribusi urgensi">
            {urgency.map(({ key, count }) => {
              const Icon = URGENCY_META[key].icon
              return (
                <li key={key} className="grid gap-1 text-sm">
                  <span className="flex items-center gap-1.5">
                    <Icon className={cn('size-4', URGENCY_META[key].className)} aria-hidden="true" />
                    {urgencyStyle(key).label}
                    <span className="ml-auto font-medium tabular-nums">
                      {count} <span className="font-normal text-muted-foreground">({pct(count / events.length)})</span>
                    </span>
                  </span>
                  <span className="h-2 overflow-hidden rounded-full bg-muted">
                    <span className={cn('block h-full rounded-full', URGENCY_BAR[key])} style={{ width: `${(count / events.length) * 100}%` }} />
                  </span>
                </li>
              )
            })}
          </ul>
        </ChartCard>
        <ChartCard title="Kecepatan Tanggap" description="Rata-rata per penanggap" className="lg:col-span-2">
          {responders.length ? (
            <div style={{ height: Math.max(120, responders.length * 40) }}>
              <HorizontalBars data={responders} dataKey="avg" format={(v) => formatMinutes(v)} />
            </div>
          ) : (
            <EmptyState icon={Timer} title="Belum ada tanggapan" />
          )}
        </ChartCard>
      </div>
    </div>
  )
}

function Kpi({ icon: Icon, label, value, hint }) {
  return (
    <Card className="gap-1 py-4 shadow-none">
      <CardHeader className="flex items-center gap-2 px-4 text-sm text-muted-foreground">
        <Icon size={16} /> {label}
      </CardHeader>
      <CardContent className="px-4">
        <p className="text-2xl font-semibold tabular-nums">{value}</p>
        <p className="text-xs text-muted-foreground">{hint}</p>
      </CardContent>
    </Card>
  )
}

function ChartCard({ title, description, className, children }) {
  return (
    <Card className={cn('gap-3 py-4 shadow-none', className)}>
      <CardHeader className="px-4">
        <CardTitle className="font-medium">{title}</CardTitle>
        {description && <CardDescription>{description}</CardDescription>}
      </CardHeader>
      <CardContent className="px-4">{children}</CardContent>
    </Card>
  )
}

function Legend({ color, icon: Icon, label, value }) {
  return (
    <li className="flex items-center gap-2">
      <span className="size-2.5 rounded-sm" style={{ background: color }} />
      <Icon size={15} className="text-muted-foreground" />
      {label}
      <strong className="font-semibold tabular-nums">{value}</strong>
    </li>
  )
}

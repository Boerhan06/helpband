import { AlertCircle, TriangleAlert, WifiOff } from 'lucide-react'
import SosPanel from '../components/SosPanel'
import BatteryTile from '../components/tiles/BatteryTile'
import DeviceTile from '../components/tiles/DeviceTile'
import HeartTile from '../components/tiles/HeartTile'
import OrientationTile from '../components/tiles/OrientationTile'
import StatusTile from '../components/tiles/StatusTile'
import { useData } from '../context/useData'
import { timeAgo } from '../utils/format'
import { sensorFaults } from '../utils/status'

export default function DashboardPage({ device, bpmHistory, events, pending, ack }) {
  const { connectionError } = useData()
  const faults = sensorFaults(device)
  const stale = Boolean(device?.stale)

  return (
    <div className="flex h-full min-h-0 flex-col gap-3.5">
      {connectionError && (
        <div
          role="alert"
          className="flex shrink-0 items-center gap-2.5 rounded-xl border border-crit/30 bg-crit-soft px-4 py-2 text-xs text-crit"
        >
          <AlertCircle className="size-4 shrink-0" aria-hidden="true" />
          <span className="font-semibold">Koneksi Firebase terputus</span>
          <span className="truncate text-foreground/80">· {connectionError}</span>
        </div>
      )}

      {stale && (
        <div
          role="status"
          className="flex shrink-0 items-center gap-2.5 rounded-xl border border-border bg-offline-soft px-4 py-2 text-xs"
        >
          <WifiOff className="size-4 shrink-0 text-offline" aria-hidden="true" />
          <span className="font-semibold">Perangkat offline</span>
          <span className="text-muted-foreground">· Data terakhir {timeAgo(device.last_seen_ms)}</span>
        </div>
      )}

      {faults.length > 0 && (
        <div
          role="alert"
          className="flex shrink-0 flex-wrap items-center gap-2 rounded-xl border border-high/40 bg-high-soft px-4 py-2 text-xs text-high"
        >
          <TriangleAlert className="size-4 shrink-0" aria-hidden="true" />
          <span className="font-semibold">Gangguan sensor:</span>
          {faults.map((f) => (
            <span key={f.key} className="rounded-md bg-background/70 px-2 py-0.5 font-medium text-foreground">
              {f.sensor}
            </span>
          ))}
        </div>
      )}

      <div className="grid min-h-0 flex-1 gap-3.5 sm:grid-cols-2 lg:min-h-112 lg:grid-cols-12 lg:grid-rows-[minmax(0,1fr)_minmax(0,1.3fr)_minmax(0,1fr)]">
        <StatusTile
          device={device}
          pending={pending}
          className="sm:col-span-2 lg:col-span-5 lg:col-start-1 lg:row-start-1"
        />
        <SosPanel
          events={events}
          pending={pending}
          ack={ack}
          stale={stale}
          className="sm:col-span-2 lg:col-span-4 lg:col-start-9 lg:row-span-3 lg:row-start-1"
        />
        <HeartTile
          device={device}
          bpmHistory={bpmHistory}
          className="sm:col-span-2 lg:col-span-8 lg:col-start-1 lg:row-start-2"
        />
        <BatteryTile device={device} className="lg:col-span-3 lg:col-start-1 lg:row-start-3" />
        <DeviceTile
          device={device}
          events={events}
          className="lg:col-span-3 lg:col-start-6 lg:row-start-1"
        />
        <OrientationTile
          device={device}
          className="sm:col-span-2 lg:col-span-5 lg:col-start-4 lg:row-start-3"
        />
      </div>
    </div>
  )
}

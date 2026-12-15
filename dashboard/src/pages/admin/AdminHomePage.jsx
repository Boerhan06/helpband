import { BellRing, Siren, Timer, Watch, Wifi } from 'lucide-react'
import DeviceMiniCard from '../../components/DeviceMiniCard'
import Tile, { TileValue } from '../../components/Tile'
import { useData } from '../../context/useData'
import { avgResponse, inRange } from '../../utils/stats'

// Dashboard admin: angka utama + kartu kecil semua gelang.
// Bila gelang banyak, hanya area kartu yang bisa di-scroll.
export default function AdminHomePage() {
  const { deviceIds, devices, totalPending, allEvents } = useData()
  const count = (fn) => deviceIds.filter((id) => fn(devices[id])).length
  const online = count((d) => d?.status === 'ONLINE')
  const offline = deviceIds.length - online
  const active = count((d) => d?.sos_active)
  const avg = avgResponse(inRange(allEvents, 14))

  return (
    <div className="flex flex-col gap-3 lg:h-full lg:min-h-120">
      <div className="grid shrink-0 grid-cols-2 gap-3 lg:grid-cols-5">
        <Stat icon={Watch} label="Total gelang" value={deviceIds.length} to="/admin/monitoring" status="Terdaftar" />
        <Stat
          icon={Wifi}
          label="Online / offline"
          value={`${online} / ${offline}`}
          to="/admin/monitoring"
          status={offline ? `${offline} perlu dicek` : 'Semua terhubung'}
          tone={offline ? 'text-high' : 'text-ok'}
        />
        <Stat
          icon={Siren}
          label="SOS aktif"
          value={active}
          to="/admin/sos"
          status={active ? 'Sedang berlangsung' : 'Tidak ada'}
          tone={active ? 'text-crit' : 'text-ok'}
        />
        <Stat
          icon={BellRing}
          label="Belum ditanggapi"
          value={totalPending}
          to="/admin/sos"
          status={totalPending ? 'Perlu tanggapan' : 'Semua beres'}
          tone={totalPending ? 'text-crit' : 'text-ok'}
        />
        <Stat
          icon={Timer}
          label="Rata-rata tanggap"
          value={avg == null ? '—' : avg.toFixed(1).replace('.', ',')}
          unit={avg == null ? null : 'menit'}
          to="/admin/laporan"
          className="col-span-2 lg:col-span-1"
          status={avg == null ? 'Belum ada data' : '14 hari terakhir'}
        />
      </div>

      <h2 className="sr-only">Semua gelang</h2>
      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3 lg:min-h-0 lg:flex-1 lg:auto-rows-[minmax(7.5rem,1fr)] lg:overflow-y-auto">
        {deviceIds.map((id) => (
          <DeviceMiniCard key={id} deviceId={id} />
        ))}
      </div>
    </div>
  )
}

function Stat({ value, unit, tone, className, ...tile }) {
  return (
    <Tile {...tile} statusTone={tone} compact className={`min-h-30 lg:min-h-30 ${className || ''}`}>
      <TileValue unit={unit}>{value}</TileValue>
    </Tile>
  )
}

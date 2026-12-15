import { Pencil, Trash2, Watch } from 'lucide-react'
import ConnectDeviceDialog from '../../components/connect/ConnectDeviceDialog'
import { useState } from 'react'
import { Link } from 'react-router-dom'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'
import { cn } from 'cn'
import ConfirmDialog from '../../components/ConfirmDialog'
import DeviceFormDialog from '../../components/devices/DeviceFormDialog'
import EmptyState from '../../components/EmptyState'
import { useData } from '../../context/useData'
import { useNow } from '../../hooks/useNow'
import { timeAgo } from '../../utils/format'

// Gelang & Penugasan: daftar gelang terdaftar, pemakai, penanggap; edit dan hapus.
export default function AssignmentsPage() {
  useNow()
  const { deviceIds, devices, wearerOf, caregiverOf, removeDevice, mode } = useData()
  const [editing, setEditing] = useState(null)
  const [deleting, setDeleting] = useState(null)

  const connect = <ConnectDeviceDialog detailPath={(id) => `/admin/gelang/${id}/perangkat`} />

  return (
    <section className="grid gap-3 rounded-xl border bg-card p-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="text-sm text-muted-foreground">
          {deviceIds.length} gelang terdaftar · {deviceIds.filter((id) => !caregiverOf(id)).length} belum ditugaskan
        </p>
        {connect}
      </div>
      {deviceIds.length === 0 ? (
        <EmptyState icon={Watch} title="Belum ada gelang" action={connect}>
          Hubungkan gelang pertama supaya datanya muncul di dashboard.
        </EmptyState>
      ) : (
        <div className="overflow-x-auto rounded-md border">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Gelang</TableHead>
                <TableHead>Pemakai</TableHead>
                <TableHead>Koneksi</TableHead>
                <TableHead>Baterai</TableHead>
                <TableHead>Penanggap</TableHead>
                <TableHead className="w-24 text-right">Aksi</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {deviceIds.map((id) => {
                const d = devices[id]
                const online = d?.status === 'ONLINE'
                const holder = caregiverOf(id)
                const low = d?.battery_pct != null && d.battery_pct < 20
                return (
                  <TableRow key={id} data-device={id}>
                    <TableCell>
                      <Link to={`/admin/gelang/${id}`} className="font-mono text-xs underline-offset-4 hover:underline">
                        {id}
                      </Link>
                    </TableCell>
                    <TableCell className="font-medium">{wearerOf(id)}</TableCell>
                    <TableCell>
                      <span className="inline-flex items-center gap-1.5 whitespace-nowrap">
                        <span className={cn('size-2 rounded-full', online ? 'bg-ok' : 'bg-offline')} aria-hidden="true" />
                        {online ? 'Online' : `Offline${d?.last_seen_ms ? `, ${timeAgo(d.last_seen_ms)}` : ''}`}
                      </span>
                    </TableCell>
                    <TableCell className={cn('tabular-nums', low && 'font-medium text-high')}>
                      {d?.battery_pct == null ? 'N/A' : `${d.battery_pct}%${low ? ', lemah' : ''}`}
                    </TableCell>
                    <TableCell>{holder ? holder.name : <span className="text-high">Belum ditugaskan</span>}</TableCell>
                    <TableCell className="text-right">
                      <Button variant="ghost" size="icon" className="size-8 cursor-pointer" aria-label={`Edit ${id}`} onClick={() => setEditing(id)}>
                        <Pencil />
                      </Button>
                      <Button variant="ghost" size="icon" className="size-8 cursor-pointer text-crit hover:text-crit" aria-label={`Hapus ${id}`} onClick={() => setDeleting(id)}>
                        <Trash2 />
                      </Button>
                    </TableCell>
                  </TableRow>
                )
              })}
            </TableBody>
          </Table>
        </div>
      )}
      <DeviceFormDialog deviceId={editing} onClose={() => setEditing(null)} />
      <ConfirmDialog
        open={deleting}
        title={`Hapus ${deleting ?? ''}?`}
        description={
          mode === 'demo'
            ? 'Gelang dan data contohnya dihapus dari daftar.'
            : 'Gelang dihapus dari daftar. Data Firebase tetap aman.'
        }
        onConfirm={() => {
          removeDevice(deleting)
          toast.success(`${deleting} dihapus dari daftar`)
        }}
        onClose={() => setDeleting(null)}
      />
    </section>
  )
}

import { Activity, Unlink, Wifi, WifiOff } from 'lucide-react'
import { useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { cn } from 'cn'
import ConfirmDialog from '../ConfirmDialog'
import { useData } from '../../context/useData'
import { useNow } from '../../hooks/useNow'
import { formatTime, timeAgo } from '../../utils/format'
import { isFresh } from './connection'
import { Tips } from './StepWait'

// Status koneksi satu gelang + Uji koneksi + Putuskan/Hapus.
// remove: { label, description, onConfirm } atau null (tanpa tombol hapus).
export default function ConnectionCard({ deviceId, remove }) {
  const now = useNow()
  const { devices, mode } = useData()
  const [confirm, setConfirm] = useState(false)
  const [failed, setFailed] = useState(false)
  const d = devices[deviceId]
  const fresh = isFresh(d, now)
  const Icon = fresh ? Wifi : WifiOff

  function test() {
    if (isFresh(d)) {
      setFailed(false)
      toast.success(`Koneksi baik: data diterima ${timeAgo(d.last_seen_ms)}`)
    } else {
      setFailed(true)
      toast.error('Tidak ada data dalam 15 detik terakhir')
    }
  }

  return (
    <section aria-labelledby="koneksi" className="grid gap-3 rounded-xl border bg-card p-5">
      <div className="flex flex-wrap items-center gap-3">
        <span className={cn('grid size-10 place-items-center rounded-full', fresh ? 'bg-ok-soft text-ok' : 'bg-offline-soft text-offline')}>
          <Icon size={18} />
        </span>
        <div className="min-w-0 flex-1">
          <h2 id="koneksi" className="font-medium">
            {fresh ? 'Terhubung' : d?.last_seen_ms ? 'Offline' : 'Belum terhubung'}
          </h2>
          <p className="text-sm text-muted-foreground">
            {d?.last_seen_ms ? `${timeAgo(d.last_seen_ms)} · ${formatTime(d.last_seen_ms)}` : `Menunggu devices/${deviceId}`}
          </p>
        </div>
        <div className="flex gap-2">
          <Button variant="outline" size="sm" className="cursor-pointer" onClick={test}>
            <Activity /> Uji
          </Button>
          {remove && (
            <Button variant="outline" size="sm" className="cursor-pointer text-crit hover:text-crit" onClick={() => setConfirm(true)}>
              <Unlink /> {remove.label}
            </Button>
          )}
        </div>
      </div>
      {failed && !fresh && <Tips mode={mode} />}
      {remove && (
        <ConfirmDialog
          open={confirm}
          title={`${remove.label} ${deviceId}?`}
          description={remove.description}
          confirmLabel={remove.label}
          onConfirm={remove.onConfirm}
          onClose={() => setConfirm(false)}
        />
      )}
    </section>
  )
}

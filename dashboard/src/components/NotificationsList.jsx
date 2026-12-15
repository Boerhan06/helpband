import { BatteryLow, BellOff, CheckCheck, Info, Siren, UserPlus, WifiOff } from 'lucide-react'
import { Link } from 'react-router-dom'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { cn } from 'cn'
import EmptyState from './EmptyState'
import { useData } from '../context/useData'
import { useNow } from '../hooks/useNow'
import { timeAgo } from '../utils/format'

const TYPE = {
  sos: { icon: Siren, className: 'bg-crit-soft text-crit' },
  battery: { icon: BatteryLow, className: 'bg-high-soft text-high' },
  offline: { icon: WifiOff, className: 'bg-offline-soft text-offline' },
  user: { icon: UserPlus, className: 'bg-muted text-muted-foreground' },
  system: { icon: Info, className: 'bg-muted text-muted-foreground' },
}

// Daftar notifikasi; yang belum dibaca diberi titik dan latar berbeda.
// linkOf(n) → tujuan saat notifikasi dibuka (mis. detail SOS), atau null.
export default function NotificationsList({ items, linkOf }) {
  useNow()
  const { markNotificationRead } = useData()
  const unread = items.filter((n) => !n.read)

  if (!items.length) {
    return <EmptyState icon={BellOff} title="Belum ada notifikasi" />
  }

  return (
    <div className="grid gap-3">
      <div className="flex items-center justify-between gap-2">
        <p className="text-sm text-muted-foreground">
          {unread.length ? `${unread.length} belum dibaca` : 'Semua sudah dibaca'}
        </p>
        <Button
          variant="outline"
          size="sm"
          className="cursor-pointer"
          disabled={!unread.length}
          onClick={() => {
            markNotificationRead(unread.map((n) => n.id))
            toast.success('Semua notifikasi ditandai dibaca')
          }}
        >
          <CheckCheck /> Baca Semua
        </Button>
      </div>
      <ul className="divide-y rounded-lg border">
        {items.map((n) => {
          const { icon: Icon, className } = TYPE[n.type] || TYPE.system
          const to = linkOf?.(n)
          return (
            <li key={n.id} data-unread={!n.read || undefined} className={cn('flex items-start gap-3 p-3', !n.read && 'bg-accent/40')}>
              <span className={cn('grid size-9 shrink-0 place-items-center rounded-full', className)}>
                <Icon size={16} />
              </span>
              <div className="min-w-0 flex-1">
                <p className="flex items-center gap-2 text-sm font-medium">
                  {!n.read && <span className="size-2 shrink-0 rounded-full bg-crit-solid" aria-label="Belum dibaca" />}
                  {to ? (
                    <Link to={to} onClick={() => markNotificationRead(n.id)} className="hover:underline">
                      {n.title}
                    </Link>
                  ) : (
                    n.title
                  )}
                </p>
                <p className="text-sm text-muted-foreground">{n.body}</p>
                <p className="mt-0.5 text-xs text-muted-foreground">{timeAgo(n.ts)}</p>
              </div>
              {!n.read && (
                <Button variant="ghost" size="sm" className="cursor-pointer" onClick={() => markNotificationRead(n.id)}>
                  Dibaca
                </Button>
              )}
            </li>
          )
        })}
      </ul>
    </div>
  )
}

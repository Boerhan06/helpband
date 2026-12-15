import { Inbox } from 'lucide-react'
import { cn } from 'cn'

// Keadaan kosong untuk daftar: ikon, judul, keterangan, dan aksi opsional.
export default function EmptyState({ icon: Icon = Inbox, title, children, action, className }) {
  return (
    <div className={cn('flex flex-col items-center justify-center gap-2 px-4 py-10 text-center', className)}>
      <span className="grid size-11 place-items-center rounded-full bg-muted text-muted-foreground">
        <Icon size={20} />
      </span>
      <p className="font-medium">{title}</p>
      {children && <p className="max-w-sm text-sm text-muted-foreground">{children}</p>}
      {action && <div className="mt-2">{action}</div>}
    </div>
  )
}

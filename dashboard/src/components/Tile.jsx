import { useContext } from 'react'
import { Link } from 'react-router-dom'
import {
  Card,
  CardAction,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from '@/components/ui/card'
import { cn } from 'cn'
import { BasePathContext } from '../context/BasePathContext'

// Kartu ringkas (Card shadcn): ikon + label, isi, satu baris status.
// Link menutupi seluruh kartu; tombol di dalamnya memakai `relative z-10`.
// solid: kartu berwarna penuh, jadi teksnya putih.
// visual: isi mengisi sisa tinggi kartu, untuk gambar/grafik.
// compact: kartu sempit; tautan hanya "→" supaya teks status tidak terpotong.
export default function Tile({
  to,
  icon: Icon,
  label,
  action,
  status,
  statusTone = 'text-muted-foreground',
  solid = false,
  visual = false,
  className = '',
  children,
}) {
  const base = useContext(BasePathContext)
  const soft = solid ? 'text-white' : 'text-muted-foreground'

  return (
    <Card
      data-tile={label}
      className={cn(
        'relative min-h-36 min-w-0 justify-between gap-2.5 py-3.5 shadow-none transition-colors hover:border-ring lg:min-h-0',
        solid && 'text-white',
        className,
      )}
    >
      <CardHeader className="gap-0 px-4">
        <CardDescription className={cn('flex min-w-0 items-center gap-2', soft)}>
          {Icon && <Icon size={16} className="shrink-0" />}
          <h2 className="sm:truncate">{label}</h2>
        </CardDescription>
        {action && <CardAction>{action}</CardAction>}
      </CardHeader>

      <CardContent className={cn('px-4', visual && 'h-24 min-h-0 lg:h-auto lg:flex-1')}>
        {children}
      </CardContent>

      <CardFooter className="justify-between gap-2 px-4 sm:whitespace-nowrap">
        <div className={cn('min-w-0 text-sm sm:truncate', solid ? 'text-white' : statusTone)}>{status}</div>
        <Link
          to={base + to}
          aria-label={`Lihat detail ${label}`}
          className={cn(
            'shrink-0 text-xs after:absolute after:inset-0 after:rounded-xl hover:underline focus-visible:outline-none focus-visible:after:ring-[3px] focus-visible:after:ring-ring/50',
            soft,
          )}
        >
          →
        </Link>
      </CardFooter>
    </Card>
  )
}

// Angka besar di kartu.
export function TileValue({ children, unit, className }) {
  return (
    <CardTitle className={cn('text-3xl tracking-tight whitespace-nowrap tabular-nums', className)}>
      {children}
      {unit && <span className="ml-1 text-base font-normal text-muted-foreground">{unit}</span>}
    </CardTitle>
  )
}

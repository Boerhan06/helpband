import { useContext } from 'react'
import { Link } from 'react-router-dom'
import { cn } from 'cn'
import { BasePathContext } from '../context/BasePathContext'

// Link kecil "Lihat detail →" yang mengikuti awalan rute (penanggap atau detail gelang admin).
export default function DetailLink({ to, label, className }) {
  const base = useContext(BasePathContext)

  return (
    <Link
      to={base + to}
      aria-label={`Lihat detail ${label}`}
      className={cn('text-xs whitespace-nowrap text-muted-foreground hover:underline', className)}
    >
      Lihat detail →
    </Link>
  )
}

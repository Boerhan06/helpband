import { ArrowRight, ArrowUp, ArrowUpRight, CircleCheck, CircleSlash, Clock, Siren } from 'lucide-react'

// Status kejadian: ikon + teks (bukan warna saja).
export const STATUS_META = {
  triggered: { icon: Siren, className: 'text-crit' },
  acknowledged: { icon: Clock, className: 'text-high' },
  resolved: { icon: CircleCheck, className: 'text-ok' },
  false_alarm: { icon: CircleSlash, className: 'text-muted-foreground' },
}

export const URGENCY_META = {
  CRITICAL: { icon: ArrowUp, className: 'text-crit' },
  HIGH: { icon: ArrowUpRight, className: 'text-high' },
  NORMAL: { icon: ArrowRight, className: 'text-muted-foreground' },
}

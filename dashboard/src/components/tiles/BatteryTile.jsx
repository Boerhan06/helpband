import { BatteryMedium } from 'lucide-react'
import { cn } from 'cn'
import Tile, { TileValue } from '../Tile'

function level(pct, offline) {
  if (pct == null) return ['Tanpa ADC', undefined, '']
  if (pct < 20) return ['Lemah', 'text-high', 'bg-high']
  if (offline) return ['Data terakhir', undefined, 'bg-offline']
  return ['Cukup', 'text-ok', 'bg-chart-1']
}

export default function BatteryTile({ device, className }) {
  const pct = device?.battery_pct
  const hasAdc = pct != null
  const [status, tone, fill] = level(pct, device?.status !== 'ONLINE')

  return (
    <Tile
      to="/perangkat"
      icon={BatteryMedium}
      label="Baterai"
      status={status}
      statusTone={tone}
      visual
      className={className}
    >
      <div className="flex h-full items-center gap-4">
        <TileValue unit={hasAdc ? '%' : undefined} className="text-4xl">
          {hasAdc ? pct : 'N/A'}
        </TileValue>
        <div className="flex h-full max-h-14 min-w-0 flex-1 items-center" aria-hidden="true">
          <div
            className={cn(
              'flex h-full flex-1 items-center justify-center rounded-lg border-2 p-1',
              hasAdc ? 'border-muted-foreground/40' : 'border-dashed border-muted-foreground/35 bg-muted/40',
            )}
          >
            {hasAdc ? (
              <div className={cn('mr-auto h-full rounded', fill)} style={{ width: `${pct}%` }} />
            ) : (
              <span className="text-[11px] font-medium text-muted-foreground">Tanpa ADC</span>
            )}
          </div>
          <div className="ml-0.5 h-1/3 w-1.5 rounded-r bg-muted-foreground/40" />
        </div>
      </div>
    </Tile>
  )
}

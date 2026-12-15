import DataTableColumnHeader from '../data-table/DataTableColumnHeader'
import { formatMinutes, responseMinutes } from '../../utils/stats'

// Kolom tambahan Log SOS admin. Dibuat sekali (lihat sosColumns.jsx); nama dibaca dari meta.
export const ADMIN_SOS_COLUMNS = [
  {
    id: 'responder',
    accessorFn: (e) => e.acknowledged_by || e.assigned_to || '',
    header: ({ column }) => <DataTableColumnHeader column={column} title="Penanggap" />,
    cell: ({ row, table }) => {
      const e = row.original
      const { userName, caregiverOf } = table.options.meta
      if (e.acknowledged_by) return userName(e.acknowledged_by)
      if (e.assigned_to) return <span>{userName(e.assigned_to)} <span className="text-xs text-muted-foreground">(ditugaskan)</span></span>
      const holder = caregiverOf(e.deviceId)
      return <span className="text-muted-foreground">{holder ? `${holder.name} (pemegang)` : 'Belum ada'}</span>
    },
    meta: { label: 'Penanggap' },
  },
  {
    id: 'response',
    accessorFn: (e) => responseMinutes(e) ?? Infinity,
    header: ({ column }) => <DataTableColumnHeader column={column} title="Waktu tanggap" />,
    cell: ({ row }) => <span className="whitespace-nowrap tabular-nums">{formatMinutes(responseMinutes(row.original))}</span>,
    meta: { label: 'Waktu tanggap' },
  },
]

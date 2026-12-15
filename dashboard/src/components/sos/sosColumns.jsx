import { Hand, RotateCw } from 'lucide-react'
import { Badge } from '@/components/ui/badge'
import { Checkbox } from '@/components/ui/checkbox'
import DataTableColumnHeader from '../data-table/DataTableColumnHeader'
import { TRIGGER_LABEL, formatBpm, formatTime, gestureLabel, timeAgo } from '../../utils/format'
import { EventStatus, UrgencyLabel } from './labels'
import SosRowActions from './SosRowActions'

const URGENCY_RANK = { NORMAL: 0, HIGH: 1, CRITICAL: 2 }
const STATUS_RANK = { triggered: 0, acknowledged: 1, resolved: 2, false_alarm: 3 }
const anyOf = (row, id, values) => values.includes(row.getValue(id))

// Kolom tabel Riwayat SOS. Dibuat SEKALI (bukan tiap render): kalau dibuat ulang, React
// memasang ulang sel dan judul kolom sehingga menu yang sedang terbuka langsung tertutup.
// Nilai yang berubah (wearerOf, onOpen) dibaca dari table.options.meta.
// extra: kolom tambahan (mis. penanggap untuk admin), juga harus stabil.
export function sosColumns(extra = []) {
  return [
    {
      id: 'select',
      header: ({ table }) => (
        <Checkbox
          checked={table.getIsAllPageRowsSelected() || (table.getIsSomePageRowsSelected() && 'indeterminate')}
          onCheckedChange={(v) => table.toggleAllPageRowsSelected(!!v)}
          aria-label="Pilih semua di halaman ini"
        />
      ),
      cell: ({ row }) => (
        <Checkbox checked={row.getIsSelected()} onCheckedChange={(v) => row.toggleSelected(!!v)} aria-label={`Pilih ${row.original.id}`} />
      ),
      enableSorting: false,
      enableHiding: false,
      meta: { className: 'w-10', stopClick: true },
    },
    {
      accessorKey: 'id',
      header: ({ column }) => <DataTableColumnHeader column={column} title="ID SOS" />,
      // Tombol supaya baris bisa dibuka dengan keyboard.
      cell: ({ row, table }) => (
        <button
          type="button"
          onClick={(ev) => {
            ev.stopPropagation()
            table.options.meta.onOpen(row.original)
          }}
          className="cursor-pointer rounded font-mono text-xs underline-offset-4 hover:underline focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"
          aria-label={`Lihat detail ${row.original.id}`}
        >
          {row.original.id}
        </button>
      ),
      meta: { label: 'ID SOS' },
      enableHiding: false,
    },
    {
      accessorKey: 'trigger_source',
      header: ({ column }) => <DataTableColumnHeader column={column} title="Pemicu" />,
      cell: ({ row }) => {
        const e = row.original
        const touch = e.trigger_source === 'touch'
        const Icon = touch ? Hand : RotateCw
        return (
          <span className="flex items-center gap-2">
            <Badge variant="outline">
              <Icon /> {TRIGGER_LABEL[e.trigger_source]}
            </Badge>
            <span className="max-w-40 truncate font-medium">{touch ? 'Sensor sentuh' : gestureLabel(e.gesture)}</span>
          </span>
        )
      },
      filterFn: anyOf,
      meta: { label: 'Pemicu' },
    },
    {
      id: 'device',
      accessorFn: (e) => e.deviceId,
      header: ({ column }) => <DataTableColumnHeader column={column} title="Gelang" />,
      cell: ({ row, table }) => (
        <span className="leading-tight">
          <span className="block font-medium">{table.options.meta.wearerOf(row.original.deviceId)}</span>
          <span className="block text-xs text-muted-foreground">{row.original.deviceId}</span>
        </span>
      ),
      filterFn: anyOf,
      meta: { label: 'Gelang' },
    },
    {
      accessorKey: 'timestamp_ms',
      header: ({ column }) => <DataTableColumnHeader column={column} title="Waktu" />,
      cell: ({ row }) => (
        <span className="leading-tight whitespace-nowrap">
          <span className="block">{formatTime(row.original.timestamp_ms)}</span>
          <span className="block text-xs text-muted-foreground">{timeAgo(row.original.timestamp_ms)}</span>
        </span>
      ),
      meta: { label: 'Waktu' },
    },
    {
      accessorKey: 'status',
      header: ({ column }) => <DataTableColumnHeader column={column} title="Status" />,
      cell: ({ row }) => <EventStatus status={row.original.status} />,
      sortingFn: (a, b) => STATUS_RANK[a.original.status] - STATUS_RANK[b.original.status],
      filterFn: anyOf,
      meta: { label: 'Status' },
    },
    {
      accessorKey: 'urgency',
      header: ({ column }) => <DataTableColumnHeader column={column} title="Urgensi" />,
      cell: ({ row }) => <UrgencyLabel urgency={row.original.urgency} />,
      sortingFn: (a, b) => URGENCY_RANK[a.original.urgency] - URGENCY_RANK[b.original.urgency],
      filterFn: anyOf,
      meta: { label: 'Urgensi' },
    },
    {
      id: 'bpm',
      accessorFn: (e) => (e.bpm_valid && e.bpm > 0 ? e.bpm : -1),
      header: ({ column }) => <DataTableColumnHeader column={column} title="BPM" />,
      cell: ({ row }) => <span className="tabular-nums">{formatBpm(row.original.bpm, row.original.bpm_valid)}</span>,
      meta: { label: 'BPM' },
    },
    ...extra,
    {
      id: 'actions',
      cell: ({ row, table }) => <SosRowActions event={row.original} onOpen={table.options.meta.onOpen} onAssign={table.options.meta.onAssign} />,
      enableSorting: false,
      enableHiding: false,
      meta: { className: 'w-10', stopClick: true },
    },
  ]
}

import { cn } from 'cn'
import DataTableColumnHeader from '../data-table/DataTableColumnHeader'
import UserActions from './UserActions'
import { ROLE_META, STATUS_META } from './userMeta'

const anyOf = (row, id, values) => values.includes(row.getValue(id))
const sortable = (title) => ({ column }) => <DataTableColumnHeader column={column} title={title} />

// Kolom tabel Pengguna. Dibuat sekali; aksi dibaca dari table.options.meta.
export const USER_COLUMNS = [
  {
    accessorKey: 'username',
    header: sortable('Username'),
    cell: ({ row }) => <span className="font-mono text-xs">{row.original.username}</span>,
    meta: { label: 'Username' },
    enableHiding: false,
  },
  { accessorKey: 'name', header: sortable('Nama'), cell: ({ row }) => <span className="font-medium">{row.original.name}</span>, meta: { label: 'Nama' } },
  { accessorKey: 'email', header: sortable('Email'), meta: { label: 'Email' } },
  { accessorKey: 'phone', header: 'Nomor HP', cell: ({ row }) => row.original.phone || '—', meta: { label: 'Nomor HP', className: 'whitespace-nowrap' } },
  {
    accessorKey: 'status',
    header: sortable('Status'),
    cell: ({ row }) => {
      const s = STATUS_META[row.original.status]
      return <span className={cn('rounded-md px-2 py-0.5 text-xs font-medium whitespace-nowrap', s.className)}>{s.label}</span>
    },
    filterFn: anyOf,
    meta: { label: 'Status' },
  },
  {
    accessorKey: 'role',
    header: sortable('Peran'),
    cell: ({ row }) => {
      const r = ROLE_META[row.original.role]
      return (
        <span className="inline-flex items-center gap-1.5">
          <r.icon className="size-4 text-muted-foreground" aria-hidden="true" /> {r.label}
        </span>
      )
    },
    filterFn: anyOf,
    meta: { label: 'Peran' },
  },
  {
    id: 'devices',
    accessorFn: (u) => u.device_ids.length,
    header: sortable('Gelang'),
    cell: ({ row }) => (row.original.role === 'admin' ? '—' : row.original.device_ids.length),
    meta: { label: 'Gelang' },
  },
  {
    id: 'actions',
    cell: ({ row, table }) => <UserActions user={row.original} {...table.options.meta} />,
    enableSorting: false,
    enableHiding: false,
    meta: { className: 'w-10' },
  },
]

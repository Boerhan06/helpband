import {
  getCoreRowModel,
  getFacetedRowModel,
  getFacetedUniqueValues,
  getFilteredRowModel,
  getPaginationRowModel,
  getSortedRowModel,
  useReactTable,
} from '@tanstack/react-table'
import { CircleCheck, Download, Hand, RotateCw, SearchX, X } from 'lucide-react'
import { useMemo, useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import DataTable from '../data-table/DataTable'
import DataTableFacetedFilter from '../data-table/DataTableFacetedFilter'
import DataTablePagination from '../data-table/DataTablePagination'
import DataTableViewOptions from '../data-table/DataTableViewOptions'
import EmptyState from '../EmptyState'
import { useData } from '../../context/useData'
import { useNow } from '../../hooks/useNow'
import { downloadText } from '../../utils/csv'
import { EVENT_STATUS_LABEL, gestureLabel, urgencyStyle } from '../../utils/format'
import { STATUS_META, URGENCY_META } from './meta'
import { sosColumns } from './sosColumns'
import { sosCsv, sosFilename } from './sosExport'
import { useRespond } from './useRespond'

const STATUS_OPTIONS = Object.keys(EVENT_STATUS_LABEL).map((v) => ({ value: v, label: EVENT_STATUS_LABEL[v], icon: STATUS_META[v].icon }))
const URGENCY_OPTIONS = ['CRITICAL', 'HIGH', 'NORMAL'].map((v) => ({ value: v, label: urgencyStyle(v).label, icon: URGENCY_META[v].icon }))
const TRIGGER_OPTIONS = [
  { value: 'gesture', label: 'Gestur', icon: RotateCw },
  { value: 'touch', label: 'Sentuhan', icon: Hand },
]

// Tabel kejadian SOS bergaya data table: cari, filter, urutkan, kolom, halaman,
// pilih banyak (aksi massal), ekspor CSV. Klik baris → onOpen(event).
// onAssign (admin) menambah aksi "Tetapkan ulang penanggap"; toolbarExtra = tombol tambahan (mis. Impor CSV).
export default function SosDataTable({ events, deviceIds, onOpen, extraColumns, onAssign, toolbarExtra, filename = '' }) {
  useNow()
  const { wearerOf, userName, caregiverOf, updateEvent } = useData()
  const act = useRespond()
  const [sorting, setSorting] = useState([{ id: 'timestamp_ms', desc: true }])
  const [columnFilters, setColumnFilters] = useState([])
  const [globalFilter, setGlobalFilter] = useState('')
  const [rowSelection, setRowSelection] = useState({})
  const [columnVisibility, setColumnVisibility] = useState({ device: deviceIds.length > 1 })

  const columns = useMemo(() => sosColumns(extraColumns), [extraColumns])
  const table = useReactTable({
    data: events,
    columns,
    meta: { wearerOf, userName, caregiverOf, onOpen, onAssign },
    state: { sorting, columnFilters, globalFilter, rowSelection, columnVisibility },
    getRowId: (e) => `${e.deviceId}/${e.id}`,
    onSortingChange: setSorting,
    onColumnFiltersChange: setColumnFilters,
    onGlobalFilterChange: setGlobalFilter,
    onRowSelectionChange: setRowSelection,
    onColumnVisibilityChange: setColumnVisibility,
    globalFilterFn: (row, _id, q) => {
      const e = row.original
      const hay = `${e.id} ${e.deviceId} ${wearerOf(e.deviceId)} ${gestureLabel(e.gesture)} ${e.note || ''}`.toLowerCase()
      return hay.includes(String(q).toLowerCase().trim())
    },
    autoResetPageIndex: false,
    initialState: { pagination: { pageSize: 10 } },
    getCoreRowModel: getCoreRowModel(),
    getFilteredRowModel: getFilteredRowModel(),
    getSortedRowModel: getSortedRowModel(),
    getPaginationRowModel: getPaginationRowModel(),
    getFacetedRowModel: getFacetedRowModel(),
    getFacetedUniqueValues: getFacetedUniqueValues(),
  })

  const filtered = columnFilters.length > 0 || globalFilter
  const selected = table.getFilteredSelectedRowModel().rows.map((r) => r.original)
  const exportRows = (rows, suffix) => {
    downloadText(sosFilename(suffix), sosCsv(rows, { wearerOf, userName }))
    toast.success(`${rows.length} kejadian diekspor ke CSV`)
  }

  function resolveSelected() {
    const ok = selected.filter((e) => e.status === 'acknowledged')
    ok.forEach((e) => updateEvent(e.deviceId, e.id, { status: 'resolved', resolved_at_ms: Date.now() }))
    const skipped = selected.length - ok.length
    toast.success(
      `${ok.length} kejadian ditandai selesai` + (skipped ? `; ${skipped} dilewati (belum ditanggapi atau sudah ditutup)` : ''),
    )
    setRowSelection({})
  }

  return (
    <div className="flex h-full min-h-0 flex-col gap-3">
      <div className="flex flex-wrap items-center gap-2">
        <Input
          value={globalFilter}
          onChange={(e) => {
            setGlobalFilter(e.target.value)
            table.setPageIndex(0)
          }}
          placeholder="Cari ID SOS, pemakai, gelang…"
          aria-label="Cari kejadian SOS"
          className="h-8 w-full sm:w-64"
        />
        <DataTableFacetedFilter column={table.getColumn('status')} title="Status" options={STATUS_OPTIONS} />
        <DataTableFacetedFilter column={table.getColumn('urgency')} title="Urgensi" options={URGENCY_OPTIONS} />
        <DataTableFacetedFilter column={table.getColumn('trigger_source')} title="Pemicu" options={TRIGGER_OPTIONS} />
        {deviceIds.length > 1 && (
          <DataTableFacetedFilter
            column={table.getColumn('device')}
            title="Gelang"
            options={deviceIds.map((id) => ({ value: id, label: `${wearerOf(id)} (${id})` }))}
          />
        )}
        {filtered && (
          <Button
            variant="ghost"
            size="sm"
            className="h-8 cursor-pointer"
            onClick={() => {
              table.resetColumnFilters()
              setGlobalFilter('')
            }}
          >
            Reset <X />
          </Button>
        )}
        <div className="ml-auto flex max-w-full flex-wrap justify-end gap-2">
          <DataTableViewOptions table={table} />
          {toolbarExtra}
          <Button
            variant="outline"
            size="sm"
            className="h-8 cursor-pointer"
            onClick={() => exportRows(table.getSortedRowModel().rows.map((r) => r.original), filename)}
          >
            <Download /> Ekspor CSV
          </Button>
        </div>
      </div>

      {selected.length > 0 && (
        <div role="region" aria-label="Aksi untuk baris terpilih" className="flex flex-wrap items-center gap-2 rounded-md border bg-muted/50 px-3 py-1.5 text-sm">
          <span className="font-medium">{selected.length} dipilih</span>
          {act && (
            <Button size="sm" variant="outline" className="h-7 cursor-pointer" onClick={resolveSelected}>
              <CircleCheck /> Tandai selesai
            </Button>
          )}
          <Button size="sm" variant="outline" className="h-7 cursor-pointer" onClick={() => exportRows(selected, `${filename}-terpilih`)}>
            <Download /> Ekspor terpilih
          </Button>
          <Button size="sm" variant="ghost" className="ml-auto h-7 cursor-pointer" onClick={() => setRowSelection({})}>
            Batal pilih
          </Button>
        </div>
      )}

      <DataTable
        table={table}
        onRowClick={onOpen}
        empty={
          <EmptyState icon={SearchX} title="Tidak ada kejadian SOS">
            {events.length ? 'Tidak ada yang cocok dengan pencarian atau filter.' : 'Belum ada kejadian SOS yang tercatat.'}
          </EmptyState>
        }
      />
      <DataTablePagination table={table} />
    </div>
  )
}

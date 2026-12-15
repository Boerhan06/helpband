import { ChevronLeft, ChevronRight, ChevronsLeft, ChevronsRight } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'

// Jumlah baris terpilih, baris per halaman, dan navigasi halaman.
export default function DataTablePagination({ table }) {
  const { pageIndex, pageSize } = table.getState().pagination
  const pages = Math.max(1, table.getPageCount())
  const selected = table.getFilteredSelectedRowModel().rows.length
  const total = table.getFilteredRowModel().rows.length

  return (
    <div className="flex flex-wrap items-center justify-between gap-3 text-sm">
      <p className="text-muted-foreground">
        {selected > 0 ? `${selected} dari ${total} baris dipilih` : `${total} baris`}
      </p>
      <div className="flex flex-wrap items-center gap-4">
        <div className="flex items-center gap-2">
          <span className="hidden sm:inline">Baris per halaman</span>
          <Select value={String(pageSize)} onValueChange={(v) => table.setPageSize(Number(v))}>
            <SelectTrigger size="sm" className="h-8 w-18" aria-label="Baris per halaman">
              <SelectValue />
            </SelectTrigger>
            <SelectContent side="top">
              {[10, 20, 50].map((n) => (
                <SelectItem key={n} value={String(n)}>
                  {n}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
        <span className="tabular-nums">
          Halaman {pageIndex + 1} dari {pages}
        </span>
        <div className="flex items-center gap-1">
          <Nav label="Halaman pertama" icon={ChevronsLeft} onClick={() => table.setPageIndex(0)} disabled={!table.getCanPreviousPage()} />
          <Nav label="Halaman sebelumnya" icon={ChevronLeft} onClick={() => table.previousPage()} disabled={!table.getCanPreviousPage()} />
          <Nav label="Halaman berikutnya" icon={ChevronRight} onClick={() => table.nextPage()} disabled={!table.getCanNextPage()} />
          <Nav label="Halaman terakhir" icon={ChevronsRight} onClick={() => table.setPageIndex(pages - 1)} disabled={!table.getCanNextPage()} />
        </div>
      </div>
    </div>
  )
}

function Nav({ label, icon: Icon, ...props }) {
  return (
    <Button variant="outline" size="icon" className="size-8 cursor-pointer" aria-label={label} title={label} {...props}>
      <Icon />
    </Button>
  )
}

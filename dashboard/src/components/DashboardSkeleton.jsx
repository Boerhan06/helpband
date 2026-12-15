import { Skeleton } from '@/components/ui/skeleton'

// Kerangka abu-abu saat data belum siap; susunannya meniru halaman Dashboard.
export default function DashboardSkeleton() {
  return (
    <div
      role="status"
      aria-label="Memuat data gelang"
      className="grid gap-3 sm:grid-cols-2 lg:h-full lg:min-h-128 lg:grid-cols-12 lg:grid-rows-[minmax(0,1fr)_minmax(0,1.3fr)_minmax(0,1fr)]"
    >
      <Skeleton className="h-40 rounded-xl sm:col-span-2 lg:col-span-5 lg:h-auto" />
      <Skeleton className="h-40 rounded-xl lg:col-span-3 lg:h-auto" />
      <Skeleton className="h-80 rounded-xl sm:col-span-2 lg:col-span-4 lg:row-span-3 lg:h-auto" />
      <Skeleton className="h-52 rounded-xl sm:col-span-2 lg:col-span-8 lg:h-auto" />
      <Skeleton className="h-40 rounded-xl lg:col-span-3 lg:h-auto" />
      <Skeleton className="h-40 rounded-xl lg:col-span-5 lg:h-auto" />
    </div>
  )
}

import { CircleCheck, Copy, Ellipsis, Eye, Siren, UserRoundCog } from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import { useRespond } from './useRespond'

// Menu "⋯" di tiap baris: lihat detail, tanggapi / tandai selesai, salin ID.
// onAssign (admin): tetapkan ulang penanggap untuk kejadian yang belum ditanggapi.
export default function SosRowActions({ event: e, onOpen, onAssign }) {
  const act = useRespond()
  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button variant="ghost" size="icon" className="size-8 cursor-pointer data-[state=open]:bg-muted" aria-label={`Aksi ${e.id}`}>
          <Ellipsis />
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-44">
        <DropdownMenuItem onClick={() => onOpen(e)}>
          <Eye /> Lihat detail
        </DropdownMenuItem>
        {act && e.status === 'triggered' && (
          <DropdownMenuItem onClick={() => act.respond(e)}>
            <Siren /> Tanggapi
          </DropdownMenuItem>
        )}
        {onAssign && e.status === 'triggered' && (
          <DropdownMenuItem onClick={() => onAssign(e)}>
            <UserRoundCog /> Tetapkan ulang penanggap
          </DropdownMenuItem>
        )}
        {act && e.status === 'acknowledged' && (
          <DropdownMenuItem onClick={() => act.resolve(e)}>
            <CircleCheck /> Tandai selesai
          </DropdownMenuItem>
        )}
        <DropdownMenuSeparator />
        <DropdownMenuItem
          onClick={() =>
            navigator.clipboard
              ?.writeText(e.id)
              .then(() => toast.success(`${e.id} disalin`))
              .catch(() => toast.error('Gagal menyalin'))
          }
        >
          <Copy /> Salin ID
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  )
}

import { CircleCheck, Ellipsis, Pencil, Power, Trash2 } from 'lucide-react'
import { Button } from '@/components/ui/button'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'

// Menu "⋯" baris pengguna: Edit, Setujui, Nonaktifkan/Aktifkan, Hapus.
// Akun sendiri tidak bisa dinonaktifkan atau dihapus.
export default function UserActions({ user: u, selfId, onEdit, onApprove, onToggle, onDelete }) {
  const self = u.id === selfId
  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button variant="ghost" size="icon" className="size-8 cursor-pointer" aria-label={`Aksi ${u.username}`}>
          <Ellipsis />
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-44">
        <DropdownMenuItem onClick={() => onEdit(u)}>
          <Pencil /> Edit
        </DropdownMenuItem>
        {u.status === 'pending' && (
          <DropdownMenuItem onClick={() => onApprove(u)}>
            <CircleCheck /> Setujui
          </DropdownMenuItem>
        )}
        {!self && u.status !== 'pending' && (
          <DropdownMenuItem onClick={() => onToggle(u)}>
            <Power /> {u.status === 'active' ? 'Nonaktifkan' : 'Aktifkan'}
          </DropdownMenuItem>
        )}
        {!self && (
          <>
            <DropdownMenuSeparator />
            <DropdownMenuItem variant="destructive" onClick={() => onDelete(u)}>
              <Trash2 /> Hapus
            </DropdownMenuItem>
          </>
        )}
      </DropdownMenuContent>
    </DropdownMenu>
  )
}

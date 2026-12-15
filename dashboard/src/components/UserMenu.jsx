import { ChevronsUpDown, LogOut, Settings, UserRound } from 'lucide-react'
import { Link } from 'react-router-dom'
import { toast } from 'sonner'
import { Avatar, AvatarFallback } from '@/components/ui/avatar'
import { Button } from '@/components/ui/button'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import { SidebarMenu, SidebarMenuButton, SidebarMenuItem, useSidebar } from '@/components/ui/sidebar'
import { useAuth } from '../context/useAuth'

const initials = (name) =>
  name
    .split(/\s+/)
    .slice(0, 2)
    .map((w) => w[0]?.toUpperCase())
    .join('')

function UserAvatar({ user, className }) {
  return (
    <Avatar className={className}>
      <AvatarFallback className="bg-primary text-xs font-medium text-primary-foreground">
        {initials(user.name)}
      </AvatarFallback>
    </Avatar>
  )
}

// Isi menu pengguna: Profil, Pengaturan, Keluar.
function MenuContent({ user, base, side, align }) {
  const { signOut } = useAuth()
  return (
    <DropdownMenuContent side={side} align={align} className="w-56">
      <DropdownMenuLabel className="flex items-center gap-2 font-normal">
        <UserAvatar user={user} className="size-8" />
        <span className="grid min-w-0 leading-tight">
          <span className="truncate font-medium">{user.name}</span>
          <span className="truncate text-xs text-muted-foreground">{user.email}</span>
        </span>
      </DropdownMenuLabel>
      <DropdownMenuSeparator />
      <DropdownMenuGroup>
        <DropdownMenuItem asChild>
          <Link to={`${base}/pengaturan/profil`}>
            <UserRound />
            Profil
          </Link>
        </DropdownMenuItem>
        <DropdownMenuItem asChild>
          <Link to={`${base}/pengaturan`}>
            <Settings />
            Pengaturan
          </Link>
        </DropdownMenuItem>
      </DropdownMenuGroup>
      <DropdownMenuSeparator />
      <DropdownMenuItem
        onSelect={() => {
          signOut()
          toast('Kamu sudah keluar.')
        }}
      >
        <LogOut />
        Keluar
      </DropdownMenuItem>
    </DropdownMenuContent>
  )
}

const baseOf = (user) => (user.role === 'admin' ? '/admin' : '')

// Kartu pengguna di bagian bawah sidebar.
export function SidebarUserMenu() {
  const { user } = useAuth()
  const { isMobile } = useSidebar()
  return (
    <SidebarMenu>
      <SidebarMenuItem>
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <SidebarMenuButton size="lg" aria-label="Menu pengguna" className="cursor-pointer data-[state=open]:bg-sidebar-accent">
              <UserAvatar user={user} className="size-8 rounded-md" />
              <span className="grid flex-1 text-left leading-tight">
                <span className="truncate font-medium">{user.name}</span>
                <span className="truncate text-xs text-muted-foreground">{user.email}</span>
              </span>
              <ChevronsUpDown className="ml-auto size-4" />
            </SidebarMenuButton>
          </DropdownMenuTrigger>
          <MenuContent user={user} base={baseOf(user)} side={isMobile ? 'bottom' : 'right'} align="end" />
        </DropdownMenu>
      </SidebarMenuItem>
    </SidebarMenu>
  )
}

// Avatar di header.
export function HeaderUserMenu() {
  const { user } = useAuth()
  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button variant="ghost" size="icon" className="cursor-pointer rounded-full" aria-label={`Akun ${user.name}`}>
          <UserAvatar user={user} className="size-8" />
        </Button>
      </DropdownMenuTrigger>
      <MenuContent user={user} base={baseOf(user)} side="bottom" align="end" />
    </DropdownMenu>
  )
}

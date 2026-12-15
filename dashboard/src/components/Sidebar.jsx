import { Watch } from 'lucide-react'
import { Link, useLocation } from 'react-router-dom'
import { Badge } from '@/components/ui/badge'
import {
  Sidebar as SidebarRoot,
  SidebarContent,
  SidebarFooter,
  SidebarGroup,
  SidebarGroupContent,
  SidebarGroupLabel,
  SidebarHeader,
  SidebarMenu,
  SidebarMenuBadge,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarRail,
  useSidebar,
} from '@/components/ui/sidebar'
import { useAuth } from '../context/useAuth'
import { itemOf } from '../menu'
import { LOCKED_MENU } from '../utils/prefs'
import { SidebarUserMenu } from './UserMenu'

// Menu aktif; detail gelang (/admin/gelang/...) dihitung bagian dari Ringkasan admin.
function activeTo(groups, pathname) {
  if (pathname.startsWith('/admin/gelang/')) return '/admin'
  return itemOf(groups, pathname)?.to
}

// Menu samping kedua peran, dikelompokkan (Umum, Halaman, Lainnya).
// Bisa diciutkan jadi ikon; di HP menjadi panel geser.
// children: pemilih gelang di bawah logo.
// badges: { '/riwayat-sos': { count, hint, alert } } angka di samping menu.
export default function Sidebar({ groups, badges = {}, children }) {
  const { user } = useAuth()
  const { pathname } = useLocation()
  const { setOpenMobile } = useSidebar()
  const admin = user.role === 'admin'
  const active = activeTo(groups, pathname)
  const home = groups[0].items[0].to
  // Menu yang disembunyikan di Pengaturan > Sidebar (halamannya tetap bisa dibuka lewat Ctrl+K).
  const hidden = new Set(user.prefs.hiddenMenu.filter((to) => !LOCKED_MENU.includes(to)))
  const shown = groups
    .map((g) => ({ ...g, items: g.items.filter((item) => !hidden.has(item.to)) }))
    .filter((g) => g.items.length > 0)

  return (
    <SidebarRoot collapsible="icon" variant="inset">
      <SidebarHeader>
        <SidebarMenu>
          <SidebarMenuItem>
            <SidebarMenuButton asChild size="lg" tooltip={admin ? 'Smart SOS, Admin' : 'Smart SOS'}>
              <Link to={home} onClick={() => setOpenMobile(false)}>
                <span className="grid size-8 shrink-0 place-items-center rounded-md bg-primary text-primary-foreground">
                  <Watch className="size-4" />
                </span>
                <span className="flex items-center gap-2 text-base font-semibold">
                  Smart SOS
                  {admin && <Badge>Admin</Badge>}
                </span>
              </Link>
            </SidebarMenuButton>
          </SidebarMenuItem>
        </SidebarMenu>
        {children}
      </SidebarHeader>

      <SidebarContent>
        <nav aria-label="Menu utama">
          {shown.map((group) => (
            <SidebarGroup key={group.label}>
              {/* Saat diciutkan, label tak terlihat menumpuk di atas menu sebelumnya; jangan sampai menghalangi klik */}
              <SidebarGroupLabel className="group-data-[collapsible=icon]:pointer-events-none">{group.label}</SidebarGroupLabel>
              <SidebarGroupContent>
                <SidebarMenu>
                  {group.items.map((item) => (
                    <MenuItem
                      key={item.to}
                      {...item}
                      active={item.to === active}
                      badge={badges[item.to]}
                      onClick={() => setOpenMobile(false)}
                    />
                  ))}
                </SidebarMenu>
              </SidebarGroupContent>
            </SidebarGroup>
          ))}
        </nav>
      </SidebarContent>

      <SidebarFooter>
        <SidebarUserMenu />
      </SidebarFooter>
      <SidebarRail />
    </SidebarRoot>
  )
}

function MenuItem({ icon: Icon, label, to, active, badge, onClick }) {
  const count = badge?.count || 0
  // Merah hanya untuk alarm (SOS); angka lain (mis. pesan) memakai warna utama.
  const tone = badge?.alert
    ? 'bg-crit-solid text-white peer-hover/menu-button:text-white peer-data-[active=true]/menu-button:text-white'
    : 'bg-primary text-primary-foreground peer-hover/menu-button:text-primary-foreground peer-data-[active=true]/menu-button:text-primary-foreground'
  return (
    <SidebarMenuItem>
      <SidebarMenuButton
        asChild
        isActive={active}
        tooltip={count > 0 ? `${label}, ${count} ${badge.hint}` : label}
      >
        <Link to={to} aria-current={active ? 'page' : undefined} onClick={onClick}>
          <Icon />
          <span>{label}</span>
        </Link>
      </SidebarMenuButton>
      {count > 0 && (
        <>
          <SidebarMenuBadge className={tone}>
            {count}
          </SidebarMenuBadge>
          {/* Pengganti angka saat sidebar diciutkan */}
          <span className={`pointer-events-none absolute top-1 right-1 hidden size-2 rounded-full group-data-[collapsible=icon]:block ${badge.alert ? 'bg-crit-solid' : 'bg-primary'}`} />
        </>
      )}
    </SidebarMenuItem>
  )
}

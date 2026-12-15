import { ArrowLeft, Settings } from 'lucide-react'
import { useEffect } from 'react'
import { Link } from 'react-router-dom'
import { Button } from '@/components/ui/button'
import { Separator } from '@/components/ui/separator'
import { SidebarInset, SidebarProvider, SidebarTrigger } from '@/components/ui/sidebar'
import { cn } from 'cn'
import AlarmBanner from './AlarmBanner'
import AlarmSoundToggle from './AlarmSoundToggle'
import CommandMenu from './CommandMenu'
import ModeBadge from './ModeBadge'
import ThemeToggle from './ThemeToggle'
import { HeaderUserMenu } from './UserMenu'
import { useAuth } from '../context/useAuth'
import { audibleEvents } from '../utils/prefs'

// Sidebar shadcn menyimpan status ciut di cookie; dibaca lagi di sini saat halaman dibuka.
const sidebarOpen = () => !document.cookie.includes('sidebar_state=false')
const APP_TITLE = 'Smart SOS Dashboard'

// Bingkai halaman untuk kedua peran: sidebar + header + banner alarm + isi.
//   command: { groups, deviceIds, events, onDevice, onEvent } untuk palet Ctrl+K
//   alarm:   { events, bannerEvents, onAck, viewTo } SOS yang belum ditanggapi.
//            bannerEvents (opsional) = yang ditampilkan di banner; halaman yang isinya sudah
//            menonjolkan alarm yang sama tidak perlu banner (suara tetap berbunyi).
export default function AppShell({ sidebar, title, subtitle, backTo, settingsTo, fixed, command, alarm, children }) {
  const { user } = useAuth()
  const pending = alarm.events.length
  // Suara hanya untuk SOS yang dipilih di Pengaturan > Notifikasi; banner tetap untuk semua.
  const audible = audibleEvents(alarm.events, user.prefs.notify).length

  // Jumlah SOS menunggu di judul tab browser.
  useEffect(() => {
    document.title = pending ? `(${pending}) SOS menunggu · ${APP_TITLE}` : APP_TITLE
  }, [pending])
  useEffect(() => () => void (document.title = APP_TITLE), [])

  return (
    <SidebarProvider defaultOpen={sidebarOpen()}>
      {sidebar}

      <SidebarInset className="min-w-0 lg:h-[calc(100svh-1rem)] lg:overflow-hidden">
        <header className="flex min-h-16 shrink-0 items-center gap-2 border-b px-4 py-2 sm:h-16 sm:py-0">
          <SidebarTrigger
            className="-ml-1 cursor-pointer"
            aria-label="Buka atau ciutkan menu"
            title="Buka atau ciutkan menu (Ctrl+B)"
          />
          <Separator orientation="vertical" className="mr-1 data-[orientation=vertical]:h-4" />
          {backTo && (
            <Button asChild variant="ghost" size="icon-sm">
              <Link to={backTo} aria-label="Kembali">
                <ArrowLeft />
              </Link>
            </Button>
          )}
          <div className="min-w-0 flex-1 leading-tight">
            <h1 className="truncate text-xl font-bold tracking-tight">{title}</h1>
            {subtitle && <p className="text-xs text-muted-foreground sm:truncate sm:text-sm">{subtitle}</p>}
          </div>
          <div className="flex shrink-0 items-center gap-1.5">
            <CommandMenu {...command} />
            <ModeBadge className="hidden xl:inline-flex" />
            <AlarmSoundToggle active={audible > 0} />
            <ThemeToggle className="cursor-pointer" />
            <Button asChild variant="ghost" size="icon" className="hidden sm:inline-flex">
              <Link to={settingsTo} aria-label="Pengaturan" title="Pengaturan">
                <Settings />
              </Link>
            </Button>
            <HeaderUserMenu />
          </div>
        </header>

        {/* fixed = tidak bisa di-scroll; layar pendek (≤660 px, mis. zoom besar atau ada banner alarm)
            boleh di-scroll supaya isi tidak terpotong. */}
        <div
          data-content
          className={cn(
            'flex min-h-0 flex-1 flex-col gap-3 p-3 sm:p-4',
            fixed
              ? 'lg:overflow-hidden lg:[@media(max-height:660px)]:overflow-y-auto'
              : 'lg:overflow-y-auto',
          )}
        >
          <AlarmBanner events={alarm.bannerEvents ?? alarm.events} onAck={alarm.onAck} viewTo={alarm.viewTo} />
          <div className="min-h-0 flex-1">{children}</div>
        </div>
      </SidebarInset>
    </SidebarProvider>
  )
}

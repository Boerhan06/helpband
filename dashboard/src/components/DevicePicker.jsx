import { ChevronsUpDown, LayoutGrid, Watch } from 'lucide-react'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuLabel,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import { SidebarMenu, SidebarMenuButton, SidebarMenuItem, useSidebar } from '@/components/ui/sidebar'
import { useData } from '../context/useData'

export const ALL = 'all'

// Pemilih gelang di atas sidebar (seperti team switcher).
// Penanggap: gelang yang dipantau. Admin (allOption): "Semua gelang" atau satu gelang.
export default function DevicePicker({ deviceIds, selected, onSelect, allOption = false }) {
  const { devices, wearerOf } = useData()
  const { isMobile, setOpenMobile } = useSidebar()
  if (!selected) return null

  const all = selected === ALL
  const many = deviceIds.length > 1 || allOption
  const online = !all && devices[selected]?.status === 'ONLINE'
  const content = (
    <>
      <span className="relative grid size-8 shrink-0 place-items-center rounded-md border bg-background">
        {all ? <LayoutGrid className="size-4" /> : <Watch className="size-4" />}
        {!all && (
          <span
            title={online ? 'Online' : 'Offline'}
            className={`absolute -right-0.5 -bottom-0.5 size-2.5 rounded-full border-2 border-sidebar ${
              online ? 'bg-ring' : 'bg-offline'
            }`}
          />
        )}
      </span>
      <span className="grid flex-1 text-left leading-tight">
        <span className="truncate font-medium">{all ? 'Semua gelang' : wearerOf(selected)}</span>
        <span className="truncate text-xs text-muted-foreground">
          {all ? `${deviceIds.length} gelang` : selected}
        </span>
      </span>
      {many && <ChevronsUpDown className="ml-auto size-4" />}
    </>
  )

  return (
    <SidebarMenu>
      <SidebarMenuItem>
        {many ? (
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <SidebarMenuButton size="lg" aria-label="Pilih gelang" className="cursor-pointer data-[state=open]:bg-sidebar-accent">
                {content}
              </SidebarMenuButton>
            </DropdownMenuTrigger>
            <DropdownMenuContent side={isMobile ? 'bottom' : 'right'} align="start" className="w-60">
              <DropdownMenuLabel>{allOption ? 'Tampilkan' : 'Gelang yang dipantau'}</DropdownMenuLabel>
              <DropdownMenuRadioGroup
                value={selected}
                onValueChange={(id) => {
                  onSelect(id)
                  setOpenMobile(false)
                }}
              >
                {allOption && (
                  <>
                    <DropdownMenuRadioItem value={ALL}>Semua gelang</DropdownMenuRadioItem>
                    <DropdownMenuSeparator />
                  </>
                )}
                {deviceIds.map((id) => (
                  <DropdownMenuRadioItem key={id} value={id}>
                    {wearerOf(id)}, {id}
                  </DropdownMenuRadioItem>
                ))}
              </DropdownMenuRadioGroup>
            </DropdownMenuContent>
          </DropdownMenu>
        ) : (
          <SidebarMenuButton asChild size="lg" tooltip={`${wearerOf(selected)}, ${selected}`}>
            <div>{content}</div>
          </SidebarMenuButton>
        )}
      </SidebarMenuItem>
    </SidebarMenu>
  )
}

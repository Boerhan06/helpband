import { Leaf, Moon, Search, Siren, Sun, Watch } from 'lucide-react'
import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { Button } from '@/components/ui/button'
import {
  CommandDialog,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
  CommandSeparator,
} from '@/components/ui/command'
import { useData } from '../context/useData'
import { useTheme } from '../context/useTheme'
import { timeAgo, urgencyStyle } from '../utils/format'

const MAC = typeof navigator !== 'undefined' && /Mac|iPhone|iPad/.test(navigator.platform)

// Tombol "Cari" di header + palet perintah (Ctrl+K / ⌘K):
// pindah halaman, cari gelang, cari ID SOS, ganti tema.
export default function CommandMenu({ groups, deviceIds, events, onDevice, onEvent }) {
  const [open, setOpen] = useState(false)
  const [query, setQuery] = useState('')
  const navigate = useNavigate()
  const { wearerOf } = useData()
  const { setTheme } = useTheme()

  useEffect(() => {
    const onKey = (e) => {
      if (e.key?.toLowerCase() === 'k' && (e.metaKey || e.ctrlKey)) {
        e.preventDefault()
        setOpen((o) => !o)
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [])

  const run = (fn) => () => {
    setOpen(false)
    setQuery('')
    fn()
  }

  return (
    <>
      <Button
        type="button"
        variant="outline"
        onClick={() => setOpen(true)}
        aria-label="Cari (Ctrl+K)"
        aria-keyshortcuts={MAC ? 'Meta+K' : 'Control+K'}
        className="size-9 cursor-pointer justify-start gap-2 px-2.5 font-normal text-muted-foreground shadow-none md:w-52 lg:w-60"
      >
        <Search className="size-4" />
        <span className="hidden md:inline">Cari…</span>
        <kbd className="pointer-events-none ml-auto hidden rounded border bg-muted px-1.5 font-mono text-[11px] md:inline">
          {MAC ? '⌘K' : 'Ctrl K'}
        </kbd>
      </Button>

      <CommandDialog
        open={open}
        onOpenChange={(o) => {
          setOpen(o)
          if (!o) setQuery('')
        }}
        title="Cari"
        description="Cari halaman, gelang, atau ID kejadian SOS"
      >
        <CommandInput placeholder="Ketik halaman, nama pemakai, atau ID SOS…" value={query} onValueChange={setQuery} />
        <CommandList>
          <CommandEmpty>Tidak ada hasil untuk “{query}”.</CommandEmpty>
          {groups.map((g) => (
            <CommandGroup key={g.label} heading={g.label}>
              {g.items.map((item) => (
                <CommandItem key={item.to} value={`halaman ${item.label}`} onSelect={run(() => navigate(item.to))}>
                  <item.icon />
                  {item.label}
                </CommandItem>
              ))}
            </CommandGroup>
          ))}
          <CommandSeparator />
          <CommandGroup heading="Gelang">
            {deviceIds.map((id) => (
              <CommandItem key={id} value={`gelang ${wearerOf(id)} ${id}`} onSelect={run(() => onDevice(id))}>
                <Watch />
                {wearerOf(id)}
                <span className="ml-auto text-xs text-muted-foreground">{id}</span>
              </CommandItem>
            ))}
          </CommandGroup>
          {/* Kejadian SOS hanya muncul saat mengetik, supaya daftar awal tidak terlalu panjang */}
          {query.trim() && (
            <CommandGroup heading="Kejadian SOS">
              {events.map((e) => (
                <CommandItem
                  key={`${e.deviceId}/${e.id}`}
                  value={`${e.id} ${wearerOf(e.deviceId)} ${e.deviceId}`}
                  onSelect={run(() => onEvent(e))}
                >
                  <Siren />
                  <span className="font-mono text-xs">{e.id}</span>
                  {wearerOf(e.deviceId)}
                  <span className="ml-auto text-xs text-muted-foreground">
                    {urgencyStyle(e.urgency).label}, {timeAgo(e.timestamp_ms)}
                  </span>
                </CommandItem>
              ))}
            </CommandGroup>
          )}
          <CommandSeparator />
          <CommandGroup heading="Tema">
            <CommandItem value="tema palet hijau bawaan" onSelect={run(() => setTheme('palet'))}>
              <Leaf />
              Tema palet hijau
            </CommandItem>
            <CommandItem value="tema terang light" onSelect={run(() => setTheme('light'))}>
              <Sun />
              Tema terang
            </CommandItem>
            <CommandItem value="tema gelap dark" onSelect={run(() => setTheme('dark'))}>
              <Moon />
              Tema gelap
            </CommandItem>
          </CommandGroup>
        </CommandList>
      </CommandDialog>
    </>
  )
}
